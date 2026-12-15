import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  dayOfWeek,
  hasOverlappingSlots,
  isBeforeCancellationCutoff,
  isSlotInPast,
  isValidDateKey,
  isValidSlot,
  slotsOverlap,
  zonedNow,
} from './time';

const TZ = 'Asia/Kolkata'; // UTC+05:30, no DST

test('date keys: real calendar dates only', () => {
  assert.equal(isValidDateKey('2026-12-15'), true);
  assert.equal(isValidDateKey('2026-02-30'), false);
  assert.equal(isValidDateKey('2026-13-01'), false);
  assert.equal(isValidDateKey('15-12-2026'), false);
});

test('day of week and date arithmetic', () => {
  assert.equal(dayOfWeek('2026-12-15'), 2); // Tuesday
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});

test('slot validation', () => {
  assert.equal(isValidSlot('09:00-11:00'), true);
  assert.equal(isValidSlot('11:00-09:00'), false);
  assert.equal(isValidSlot('09:00-09:00'), false);
  assert.equal(isValidSlot('9:00-11:00'), false);
  assert.equal(isValidSlot('24:00-25:00'), false);
});

test('slot overlap detection', () => {
  assert.equal(slotsOverlap('09:00-11:00', '10:00-12:00'), true);
  assert.equal(slotsOverlap('09:00-11:00', '11:00-12:00'), false); // touching is fine
  assert.equal(hasOverlappingSlots(['09:00-11:00', '11:00-13:00']), false);
  assert.equal(hasOverlappingSlots(['09:00-11:00', '10:30-12:00']), true);
  assert.equal(hasOverlappingSlots(['09:00-11:00', '09:00-11:00']), true);
});

test('zonedNow converts UTC to the business time zone', () => {
  // 2026-12-15 20:00 UTC == 2026-12-16 01:30 in Kolkata
  const n = zonedNow(TZ, new Date('2026-12-15T20:00:00Z'));
  assert.deepEqual(n, { dateKey: '2026-12-16', time: '01:30' });
});

test('isSlotInPast uses the business time zone', () => {
  const now = new Date('2026-12-15T04:30:00Z'); // 10:00 in Kolkata
  assert.equal(isSlotInPast('2026-12-15', '09:00-11:00', TZ, now), true); // already started
  assert.equal(isSlotInPast('2026-12-15', '10:30-12:00', TZ, now), false);
  assert.equal(isSlotInPast('2026-12-14', '18:00-19:00', TZ, now), true);
  assert.equal(isSlotInPast('2026-12-16', '06:00-07:00', TZ, now), false);
});

test('cancellation cut-off is measured against the slot start', () => {
  const now = new Date('2026-12-15T04:30:00Z'); // 10:00 Kolkata
  // cut-off 2h: slot at 12:30 is exactly 2.5h away -> allowed; 11:30 is 1.5h away -> not allowed
  assert.equal(isBeforeCancellationCutoff('2026-12-15', '12:30-14:00', 2, TZ, now), true);
  assert.equal(isBeforeCancellationCutoff('2026-12-15', '12:00-14:00', 2, TZ, now), true); // exactly 2h
  assert.equal(isBeforeCancellationCutoff('2026-12-15', '11:30-13:00', 2, TZ, now), false);
  assert.equal(isBeforeCancellationCutoff('2026-12-16', '09:00-10:00', 2, TZ, now), true);
});
