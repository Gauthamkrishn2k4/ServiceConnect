import { Types } from 'mongoose';
import { env } from '../config/env';
import { ProviderProfile, ServiceCategory, ServiceListing, ServiceRequest, User } from '../models';
import type { AuthUser, RequestStatus, Role } from '../types';
import { ApiError } from '../utils/ApiError';
import { generateRequestReference, isDuplicateKeyError } from '../utils/misc';
import { CUSTOMER_CANCELLABLE, canProviderTransition } from '../utils/statusTransitions';
import { addDays, isBeforeCancellationCutoff, toUtcDate, zonedNow } from '../utils/time';
import type {
  AdminRequestListQuery,
  CancelRequestInput,
  CreateRequestInput,
  ProviderStatusInput,
  RequestListQuery,
} from '../validators/request.validators';
import { getDaySlots } from './availability.service';
import { toRequestDto, type RequestDto, type RequestSource } from './request.mapper';

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const REASON_MESSAGES = {
  BLOCKED: 'The provider is not available at this time',
  BOOKED: 'This time slot has already been booked',
  PAST: 'This time slot has already started or passed',
} as const;

function populated(query: ReturnType<typeof ServiceRequest.find>) {
  return query.populate('customerId', 'name phone').populate('providerId', 'phone');
}

async function loadOne(id: Types.ObjectId | string): Promise<RequestSource | null> {
  const doc = await ServiceRequest.findById(id).populate('customerId', 'name phone').populate('providerId', 'phone');
  return doc as unknown as RequestSource | null;
}

async function loadMany(
  filter: Record<string, unknown>,
  options: { page?: number; limit?: number; sort?: Record<string, 1 | -1> } = {},
): Promise<RequestSource[]> {
  const { page = 1, limit = 10, sort = { createdAt: -1 } } = options;
  const docs = await populated(
    ServiceRequest.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
  );
  return docs as unknown as RequestSource[];
}

function toDtos(docs: RequestSource[], viewer: Role): RequestDto[] {
  return docs.map((d) => toRequestDto(d, viewer));
}

async function countByStatus(match: Record<string, unknown>): Promise<Record<RequestStatus, number>> {
  const rows = await ServiceRequest.aggregate<{ _id: RequestStatus; count: number }>([
    { $match: match },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const counts: Record<RequestStatus, number> = {
    PENDING: 0,
    ACCEPTED: 0,
    REJECTED: 0,
    IN_PROGRESS: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  };
  for (const row of rows) counts[row._id] = row.count;
  return counts;
}

/** Server-side validation of the requested date/slot (never trust the client's availability view). */
async function assertBookableSlot(providerId: string, availability: Parameters<typeof getDaySlots>[0], date: string, slot: string) {
  const today = zonedNow(env.BUSINESS_TIMEZONE).dateKey;
  if (date < today) throw ApiError.badRequest('The requested date is in the past', 'DATE_IN_PAST');
  if (date > addDays(today, env.MAX_BOOKING_ADVANCE_DAYS)) {
    throw ApiError.badRequest(
      `Bookings can only be made up to ${env.MAX_BOOKING_ADVANCE_DAYS} days in advance`,
      'DATE_TOO_FAR',
    );
  }

  const day = await getDaySlots(availability, providerId, date);
  const match = day.slots.find((s) => s.slot === slot);
  if (!match) {
    throw ApiError.badRequest('The provider does not work during this time slot', 'INVALID_SLOT');
  }
  if (!match.available) {
    const reason = match.reason ?? 'BLOCKED';
    throw reason === 'BOOKED'
      ? ApiError.conflict(REASON_MESSAGES.BOOKED, 'SLOT_UNAVAILABLE')
      : ApiError.badRequest(REASON_MESSAGES[reason], 'SLOT_UNAVAILABLE');
  }
}

/* ------------------------------------------------------------------ */
/* Customer                                                            */
/* ------------------------------------------------------------------ */
export async function createRequest(customer: AuthUser, input: CreateRequestInput): Promise<RequestDto> {
  const [providerUser, profile, listing] = await Promise.all([
    User.findOne({ _id: input.providerId, role: 'PROVIDER' }).select('accountStatus'),
    ProviderProfile.findOne({ userId: input.providerId }),
    ServiceListing.findById(input.serviceListingId),
  ]);

  if (!providerUser || !profile || providerUser.accountStatus !== 'ACTIVE' || profile.approvalStatus !== 'APPROVED') {
    throw ApiError.badRequest('This provider is not available for booking', 'PROVIDER_UNAVAILABLE');
  }
  if (!listing || String(listing.providerId) !== input.providerId) {
    throw ApiError.badRequest('The selected service does not belong to this provider', 'LISTING_MISMATCH');
  }
  if (!listing.isActive) throw ApiError.badRequest('This service is no longer offered', 'LISTING_INACTIVE');

  const category = await ServiceCategory.findById(listing.categoryId);
  if (!category || !category.isActive) {
    throw ApiError.badRequest('This service category is currently unavailable', 'CATEGORY_INACTIVE');
  }

  await assertBookableSlot(input.providerId, profile.availability, input.requestedDate, input.requestedTimeSlot);

  const now = new Date();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const created = await ServiceRequest.create({
        requestReference: generateRequestReference(now),
        customerId: customer.id,
        providerId: input.providerId,
        serviceListingId: listing._id,
        serviceSnapshot: {
          title: listing.title,
          categoryName: category.name,
          baseRate: listing.baseRate,
          rateUnit: listing.rateUnit,
          providerName: profile.displayName,
        },
        requestedDate: toUtcDate(input.requestedDate),
        requestedTimeSlot: input.requestedTimeSlot,
        serviceAddress: input.serviceAddress,
        problemDescription: input.problemDescription,
        status: 'PENDING',
        slotLocked: true,
        statusHistory: [
          {
            status: 'PENDING',
            changedBy: new Types.ObjectId(customer.id),
            changedByRole: 'CUSTOMER',
            at: now,
            note: 'Request created',
          },
        ],
      });
      const doc = await loadOne(created._id);
      if (!doc) throw ApiError.notFound('Service request not found');
      return toRequestDto(doc, 'CUSTOMER');
    } catch (err) {
      if (isDuplicateKeyError(err, 'requestReference')) continue; // astronomically rare; try a new reference
      if (isDuplicateKeyError(err, 'requestedTimeSlot')) {
        throw ApiError.conflict(REASON_MESSAGES.BOOKED, 'SLOT_UNAVAILABLE');
      }
      throw err;
    }
  }
  throw new ApiError(500, 'Could not generate a unique request reference. Please try again.', 'REFERENCE_FAILED');
}

export async function listCustomerRequests(customerId: string, query: RequestListQuery) {
  const filter: Record<string, unknown> = { customerId: new Types.ObjectId(customerId) };
  if (query.status) filter.status = query.status;
  const [docs, total] = await Promise.all([
    loadMany(filter, { page: query.page, limit: query.limit }),
    ServiceRequest.countDocuments(filter),
  ]);
  return { items: toDtos(docs, 'CUSTOMER'), total };
}

export async function cancelRequest(customer: AuthUser, requestId: string, input: CancelRequestInput): Promise<RequestDto> {
  const existing = await ServiceRequest.findById(requestId);
  if (!existing) throw ApiError.notFound('Service request not found');
  if (String(existing.customerId) !== customer.id) {
    throw ApiError.forbidden('You can only cancel your own requests');
  }

  if (!CUSTOMER_CANCELLABLE.includes(existing.status)) {
    throw ApiError.conflict(
      `A request that is ${existing.status.replace('_', ' ').toLowerCase()} can no longer be cancelled`,
      'NOT_CANCELLABLE',
    );
  }
  if (existing.status === 'ACCEPTED') {
    const date = existing.requestedDate.toISOString().slice(0, 10);
    if (!isBeforeCancellationCutoff(date, existing.requestedTimeSlot, env.CANCELLATION_CUTOFF_HOURS, env.BUSINESS_TIMEZONE)) {
      throw ApiError.conflict(
        `Accepted requests can only be cancelled at least ${env.CANCELLATION_CUTOFF_HOURS} hour(s) before the appointment`,
        'CANCELLATION_WINDOW_PASSED',
      );
    }
  }

  // Compare-and-set on the status we validated, so a provider accepting/starting the job at the
  // same moment cannot be overwritten by a stale cancellation.
  const updated = await ServiceRequest.findOneAndUpdate(
    { _id: existing._id, status: existing.status },
    {
      $set: { status: 'CANCELLED', slotLocked: false },
      $push: {
        statusHistory: {
          status: 'CANCELLED',
          changedBy: new Types.ObjectId(customer.id),
          changedByRole: 'CUSTOMER',
          at: new Date(),
          note: input.reason || 'Cancelled by customer',
        },
      },
    },
    { new: true },
  );
  if (!updated) {
    throw ApiError.conflict('The request was just updated. Please refresh and try again.', 'CONCURRENT_UPDATE');
  }
  const doc = await loadOne(updated._id);
  if (!doc) throw ApiError.notFound('Service request not found');
  return toRequestDto(doc, 'CUSTOMER');
}

/* ------------------------------------------------------------------ */
/* Provider                                                            */
/* ------------------------------------------------------------------ */
export async function listProviderRequests(providerId: string, query: RequestListQuery) {
  const filter: Record<string, unknown> = { providerId: new Types.ObjectId(providerId) };
  if (query.status) filter.status = query.status;
  const [docs, total] = await Promise.all([
    loadMany(filter, { page: query.page, limit: query.limit }),
    ServiceRequest.countDocuments(filter),
  ]);
  return { items: toDtos(docs, 'PROVIDER'), total };
}

export async function updateProviderRequestStatus(
  provider: AuthUser,
  requestId: string,
  input: ProviderStatusInput,
): Promise<RequestDto> {
  const existing = await ServiceRequest.findById(requestId);
  if (!existing) throw ApiError.notFound('Service request not found');
  if (String(existing.providerId) !== provider.id) {
    throw ApiError.forbidden('This request is not assigned to you');
  }

  const profile = await ProviderProfile.findOne({ userId: provider.id }).select('approvalStatus');
  if (profile?.approvalStatus !== 'APPROVED') {
    throw ApiError.forbidden('Your provider account must be approved before you can manage requests', 'PROVIDER_NOT_APPROVED');
  }

  if (!canProviderTransition(existing.status, input.status)) {
    throw ApiError.conflict(
      `Invalid status change: a ${existing.status.replace('_', ' ').toLowerCase()} request cannot be set to ${input.status.replace('_', ' ').toLowerCase()}`,
      'INVALID_STATUS_TRANSITION',
    );
  }

  const releasesSlot = input.status === 'REJECTED' || input.status === 'COMPLETED';
  const updated = await ServiceRequest.findOneAndUpdate(
    { _id: existing._id, status: existing.status },
    {
      $set: { status: input.status, ...(releasesSlot ? { slotLocked: false } : {}) },
      $push: {
        statusHistory: {
          status: input.status,
          changedBy: new Types.ObjectId(provider.id),
          changedByRole: 'PROVIDER',
          at: new Date(),
          note: input.note,
        },
      },
    },
    { new: true },
  );
  if (!updated) {
    throw ApiError.conflict('The request was just updated. Please refresh and try again.', 'CONCURRENT_UPDATE');
  }
  const doc = await loadOne(updated._id);
  if (!doc) throw ApiError.notFound('Service request not found');
  return toRequestDto(doc, 'PROVIDER');
}

/* ------------------------------------------------------------------ */
/* Shared detail view                                                  */
/* ------------------------------------------------------------------ */
export async function getRequestForUser(user: AuthUser, requestId: string): Promise<RequestDto> {
  const doc = await loadOne(requestId);
  if (!doc) throw ApiError.notFound('Service request not found');

  const isCustomer = doc.customerId !== null && String(doc.customerId._id) === user.id;
  const isProvider = doc.providerId !== null && String(doc.providerId._id) === user.id;
  const allowed = user.role === 'ADMIN' || (user.role === 'CUSTOMER' && isCustomer) || (user.role === 'PROVIDER' && isProvider);
  if (!allowed) throw ApiError.forbidden('You do not have access to this request');

  return toRequestDto(doc, user.role);
}

/* ------------------------------------------------------------------ */
/* Dashboards (all numbers computed from the database)                 */
/* ------------------------------------------------------------------ */
export async function getCustomerDashboard(customerId: string) {
  const match = { customerId: new Types.ObjectId(customerId) };
  const [counts, recent] = await Promise.all([countByStatus(match), loadMany(match, { limit: 5 })]);
  return {
    counts: {
      pending: counts.PENDING,
      accepted: counts.ACCEPTED,
      inProgress: counts.IN_PROGRESS,
      completed: counts.COMPLETED,
      cancelled: counts.CANCELLED,
      rejected: counts.REJECTED,
      total: Object.values(counts).reduce((a, b) => a + b, 0),
    },
    recent: toDtos(recent, 'CUSTOMER'),
  };
}

export async function getProviderDashboard(providerId: string) {
  const owner = { providerId: new Types.ObjectId(providerId) };
  const today = toUtcDate(zonedNow(env.BUSINESS_TIMEZONE).dateKey);
  const todayFilter = { ...owner, status: "ACCEPTED" as const, requestedDate: today };

  const [counts, todayCount, pending, todayAppointments, inProgress] = await Promise.all([
    countByStatus(owner),
    ServiceRequest.countDocuments(todayFilter),
    loadMany({ ...owner, status: 'PENDING' }, { limit: 5, sort: { requestedDate: 1, createdAt: 1 } }),
    loadMany(todayFilter, { limit: 20, sort: { requestedTimeSlot: 1 } }),
    loadMany({ ...owner, status: 'IN_PROGRESS' }, { limit: 5, sort: { updatedAt: -1 } }),
  ]);

  return {
    counts: {
      pending: counts.PENDING,
      todayAccepted: todayCount,
      inProgress: counts.IN_PROGRESS,
      completed: counts.COMPLETED,
    },
    pending: toDtos(pending, 'PROVIDER'),
    todayAppointments: toDtos(todayAppointments, 'PROVIDER'),
    inProgress: toDtos(inProgress, 'PROVIDER'),
  };
}

/* ------------------------------------------------------------------ */
/* Admin                                                               */
/* ------------------------------------------------------------------ */
export async function listAllRequests(query: AdminRequestListQuery) {
  const filter: Record<string, unknown> = {};
  if (query.status) filter.status = query.status;
  if (query.q) filter.requestReference = new RegExp(`^${query.q.replace(/[^A-Za-z0-9-]/g, '')}`, 'i');
  const [docs, total] = await Promise.all([
    loadMany(filter, { page: query.page, limit: query.limit }),
    ServiceRequest.countDocuments(filter),
  ]);
  return { items: toDtos(docs, 'ADMIN'), total };
}

export { countByStatus };
