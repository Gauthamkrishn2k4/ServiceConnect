import { env } from '../config/env';
import { ProviderProfile, ServiceRequest } from '../models';
import type { Availability } from '../types';
import { ApiError } from '../utils/ApiError';
import { ACTIVE_BOOKING_STATUSES } from '../utils/statusTransitions';
import {
  addDays,
  dayOfWeek,
  isSlotInPast,
  slotsOverlap,
  sortSlots,
  toUtcDate,
  zonedNow,
} from '../utils/time';
import type { AvailabilityInput } from '../validators/provider.validators';

export type UnavailableReason = 'BLOCKED' | 'BOOKED' | 'PAST';

export interface SlotState {
  slot: string;
  available: boolean;
  reason?: UnavailableReason;
}

export interface DaySlots {
  date: string;
  isWorkingDay: boolean;
  slots: SlotState[];
}

/** Computes, for one calendar day, every slot the provider works and whether it can still be booked. */
export async function getDaySlots(
  availability: Availability,
  providerId: string,
  dateKey: string,
): Promise<DaySlots> {
  const workingSlots = sortSlots(
    availability.weekly.find((d) => d.dayOfWeek === dayOfWeek(dateKey))?.slots ?? [],
  );
  if (workingSlots.length === 0) return { date: dateKey, isWorkingDay: false, slots: [] };

  const blocked = availability.blockedDates.find((b) => b.date === dateKey);
  const wholeDayBlocked = blocked !== undefined && blocked.slots.length === 0;

  const booked = await ServiceRequest.find({
    providerId,
    requestedDate: toUtcDate(dateKey),
    status: { $in: ACTIVE_BOOKING_STATUSES },
  }).select('requestedTimeSlot');
  const bookedSlots = booked.map((b) => b.requestedTimeSlot);

  const slots = workingSlots.map<SlotState>((slot) => {
    if (isSlotInPast(dateKey, slot, env.BUSINESS_TIMEZONE)) return { slot, available: false, reason: 'PAST' };
    if (wholeDayBlocked || blocked?.slots.includes(slot)) return { slot, available: false, reason: 'BLOCKED' };
    if (bookedSlots.some((b) => slotsOverlap(b, slot))) return { slot, available: false, reason: 'BOOKED' };
    return { slot, available: true };
  });

  return { date: dateKey, isWorkingDay: true, slots };
}

export async function getOwnAvailability(providerId: string): Promise<Availability> {
  const profile = await ProviderProfile.findOne({ userId: providerId }).select('availability');
  if (!profile) throw ApiError.notFound('Create your provider profile first', 'PROFILE_REQUIRED');
  return normalise(profile.availability);
}

function normalise(a: Availability): Availability {
  return {
    weekly: [...a.weekly]
      .sort((x, y) => x.dayOfWeek - y.dayOfWeek)
      .map((d) => ({ dayOfWeek: d.dayOfWeek, slots: sortSlots(d.slots) })),
    blockedDates: [...a.blockedDates]
      .sort((x, y) => x.date.localeCompare(y.date))
      .map((b) => ({ date: b.date, slots: sortSlots(b.slots) })),
  };
}

export async function updateOwnAvailability(providerId: string, input: AvailabilityInput): Promise<Availability> {
  const profile = await ProviderProfile.findOne({ userId: providerId });
  if (!profile) throw ApiError.notFound('Create your provider profile first', 'PROFILE_REQUIRED');

  const today = zonedNow(env.BUSINESS_TIMEZONE).dateKey;
  const horizon = addDays(today, 366);

  // Past blocked dates are meaningless, so they are pruned rather than rejected.
  const blockedDates = input.blockedDates.filter((b) => b.date >= today);
  if (blockedDates.some((b) => b.date > horizon)) {
    throw ApiError.badRequest('Blocked dates cannot be more than a year ahead', 'DATE_TOO_FAR');
  }

  // A date/slot cannot be blocked while an active booking sits on it; the provider must
  // resolve (reject/complete) that request first so customers are never silently stranded.
  if (blockedDates.length > 0) {
    const active = await ServiceRequest.find({
      providerId,
      status: { $in: ACTIVE_BOOKING_STATUSES },
      requestedDate: { $in: blockedDates.map((b) => toUtcDate(b.date)) },
    }).select('requestedDate requestedTimeSlot requestReference');

    const conflicts = active.filter((r) => {
      const date = r.requestedDate.toISOString().slice(0, 10);
      const entry = blockedDates.find((b) => b.date === date);
      return entry !== undefined && (entry.slots.length === 0 || entry.slots.some((s) => slotsOverlap(s, r.requestedTimeSlot)));
    });
    if (conflicts.length > 0) {
      const refs = conflicts.map((c) => c.requestReference).join(', ');
      throw ApiError.conflict(
        `Cannot block time that already has active bookings (${refs}). Reject or complete them first.`,
        'BOOKINGS_EXIST',
      );
    }
  }

  profile.availability = normalise({ weekly: input.weekly, blockedDates });
  await profile.save();
  return profile.availability;
}
