/**
 * Pure date/time helpers. Dates are handled as "YYYY-MM-DD" keys and slots as "HH:mm-HH:mm"
 * strings, and "now" is always evaluated in the configured business time zone so that
 * "today", "in the past" and cancellation cut-offs do not depend on the server's locale.
 */

export const SLOT_REGEX = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/;
export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateKey(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const d = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** YYYY-MM-DD -> Date at 00:00 UTC (how requestedDate is stored). */
export function toUtcDate(dateKey: string): Date {
  return new Date(`${dateKey}T00:00:00.000Z`);
}

export function dayOfWeek(dateKey: string): number {
  return toUtcDate(dateKey).getUTCDay();
}

export function addDays(dateKey: string, days: number): string {
  const d = toUtcDate(dateKey);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export interface ParsedSlot {
  start: string;
  end: string;
  startMin: number;
  endMin: number;
}

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function parseSlot(slot: string): ParsedSlot {
  const [start = '00:00', end = '00:00'] = slot.split('-');
  return { start, end, startMin: toMinutes(start), endMin: toMinutes(end) };
}

export function isValidSlot(slot: string): boolean {
  if (!SLOT_REGEX.test(slot)) return false;
  const p = parseSlot(slot);
  return p.startMin < p.endMin;
}

export function slotsOverlap(a: string, b: string): boolean {
  const x = parseSlot(a);
  const y = parseSlot(b);
  return x.startMin < y.endMin && y.startMin < x.endMin;
}

export function sortSlots(slots: string[]): string[] {
  return [...slots].sort((a, b) => parseSlot(a).startMin - parseSlot(b).startMin);
}

/** True if any two slots in the list overlap (or are duplicated). */
export function hasOverlappingSlots(slots: string[]): boolean {
  const sorted = sortSlots(slots);
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1];
    const cur = sorted[i];
    if (prev !== undefined && cur !== undefined && slotsOverlap(prev, cur)) return true;
  }
  return false;
}

export interface ZonedNow {
  dateKey: string;
  time: string; // HH:mm
}

export function zonedNow(timeZone: string, now: Date = new Date()): ZonedNow {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: string): string => parts.find((p) => p.type === type)?.value ?? '00';
  return {
    dateKey: `${get('year')}-${get('month')}-${get('day')}`,
    time: `${get('hour')}:${get('minute')}`,
  };
}

const stamp = (dateKey: string, time: string): string => `${dateKey}T${time}`;

/** The slot has already started (in the business time zone). */
export function isSlotInPast(dateKey: string, slot: string, timeZone: string, now: Date = new Date()): boolean {
  const n = zonedNow(timeZone, now);
  return stamp(dateKey, parseSlot(slot).start) <= stamp(n.dateKey, n.time);
}

/** There are still at least `cutoffHours` hours before the slot starts. */
export function isBeforeCancellationCutoff(
  dateKey: string,
  slot: string,
  cutoffHours: number,
  timeZone: string,
  now: Date = new Date(),
): boolean {
  const later = zonedNow(timeZone, new Date(now.getTime() + cutoffHours * 3_600_000));
  return stamp(dateKey, parseSlot(slot).start) >= stamp(later.dateKey, later.time);
}
