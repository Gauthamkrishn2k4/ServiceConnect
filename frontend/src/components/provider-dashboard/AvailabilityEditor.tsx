'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Availability, BlockedDate } from '@/types';
import { ApiClientError } from '@/lib/http';
import { errorMessage } from '@/lib/api-client';
import { DAY_NAMES, formatDate, formatSlot, todayLocalKey } from '@/lib/format';
import { providerService } from '@/lib/services';
import { buildSlot, isValidSlot, slotsOverlap, sortSlots } from '@/lib/time';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Feedback';
import { Card } from '@/components/ui/Card';

const PRESET_SLOTS = ['09:00-11:00', '11:00-13:00', '14:00-16:00', '16:00-18:00'];
// Monday first for readability; values are JS day numbers (0 = Sunday)
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

type WeeklyMap = Record<number, string[]>;

function toMap(a: Availability): WeeklyMap {
  const map: WeeklyMap = {};
  for (const d of a.weekly) map[d.dayOfWeek] = sortSlots(d.slots);
  return map;
}

export function AvailabilityEditor({ initial }: { initial: Availability }) {
  const router = useRouter();
  const [weekly, setWeekly] = useState<WeeklyMap>(toMap(initial));
  const [blocked, setBlocked] = useState<BlockedDate[]>(initial.blockedDates);
  const [drafts, setDrafts] = useState<Record<number, { start: string; end: string }>>({});
  const [dayErrors, setDayErrors] = useState<Record<number, string>>({});
  const [blockDraft, setBlockDraft] = useState({ date: '', start: '', end: '' });
  const [blockError, setBlockError] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const draftFor = (day: number) => drafts[day] ?? { start: '', end: '' };

  function addSlot(day: number) {
    const { start, end } = draftFor(day);
    const slot = buildSlot(start, end);
    const existing = weekly[day] ?? [];
    if (!start || !end || !isValidSlot(slot)) return setDayErrors({ ...dayErrors, [day]: 'Choose a start time that is before the end time.' });
    if (existing.some((s) => slotsOverlap(s, slot))) return setDayErrors({ ...dayErrors, [day]: 'This slot overlaps an existing slot.' });
    setDayErrors({ ...dayErrors, [day]: '' });
    setWeekly({ ...weekly, [day]: sortSlots([...existing, slot]) });
    setDrafts({ ...drafts, [day]: { start: '', end: '' } });
  }

  function removeSlot(day: number, slot: string) {
    setWeekly({ ...weekly, [day]: (weekly[day] ?? []).filter((s) => s !== slot) });
  }

  function applyPreset() {
    const next: WeeklyMap = { ...weekly };
    for (const d of [1, 2, 3, 4, 5, 6]) next[d] = [...PRESET_SLOTS];
    setWeekly(next);
  }

  function addBlocked() {
    setBlockError(null);
    const { date, start, end } = blockDraft;
    if (!date) return setBlockError('Choose a date to block.');
    if (date < todayLocalKey()) return setBlockError('You can only block today or future dates.');
    if ((start && !end) || (!start && end)) return setBlockError('Enter both a start and end time, or leave both empty to block the whole day.');
    const slots = start && end ? [buildSlot(start, end)] : [];
    if (slots[0] && !isValidSlot(slots[0])) return setBlockError('The start time must be before the end time.');

    const existing = blocked.find((b) => b.date === date);
    if (existing && existing.slots.length === 0) return setBlockError('This whole day is already blocked.');
    if (existing && slots.length === 0) {
      setBlocked(blocked.map((b) => (b.date === date ? { date, slots: [] } : b)));
    } else if (existing) {
      setBlocked(blocked.map((b) => (b.date === date ? { date, slots: sortSlots([...new Set([...b.slots, ...slots])]) } : b)));
    } else {
      setBlocked([...blocked, { date, slots }].sort((a, b) => a.date.localeCompare(b.date)));
    }
    setBlockDraft({ date: '', start: '', end: '' });
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const payload: Availability = {
        weekly: DAY_ORDER.map((d) => ({ dayOfWeek: d, slots: weekly[d] ?? [] })).filter((d) => d.slots.length > 0),
        blockedDates: blocked,
      };
      const saved = await providerService.saveAvailability(payload);
      setBlocked(saved.blockedDates);
      setMessage({ tone: 'success', text: 'Availability saved.' });
      router.refresh();
    } catch (err) {
      const detail = err instanceof ApiClientError && err.fieldErrors.length > 0 ? ` (${err.fieldErrors.map((f) => f.message).join('; ')})` : '';
      setMessage({ tone: 'error', text: `${errorMessage(err)}${detail}` });
    } finally {
      setSaving(false);
    }
  }

  const field = 'rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm';

  return (
    <div className="space-y-6">
      {message && <Alert tone={message.tone}>{message.text}</Alert>}

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">Weekly schedule</h2>
            <p className="text-sm text-slate-600">Add the time slots customers can book on each working day. Days without slots are days off.</p>
          </div>
          <Button variant="secondary" onClick={applyPreset}>
            Use Mon–Sat 9–6 preset
          </Button>
        </div>

        <ul className="divide-y divide-slate-200">
          {DAY_ORDER.map((day) => {
            const slots = weekly[day] ?? [];
            const draft = draftFor(day);
            return (
              <li key={day} className="py-3">
                <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                  <p className="w-28 shrink-0 text-sm font-semibold text-slate-800">{DAY_NAMES[day]}</p>
                  <div className="min-w-0 flex-1">
                    {slots.length === 0 ? (
                      <p className="text-sm text-slate-500">Day off</p>
                    ) : (
                      <ul className="flex flex-wrap gap-2">
                        {slots.map((s) => (
                          <li key={s} className="flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-800">
                            {formatSlot(s)}
                            <button type="button" aria-label={`Remove ${formatSlot(s)} on ${DAY_NAMES[day]}`} onClick={() => removeSlot(day, s)} className="ml-1 rounded-full px-1 text-brand-800 hover:bg-brand-100">
                              ×
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <label className="sr-only" htmlFor={`start-${day}`}>
                        Start time for {DAY_NAMES[day]}
                      </label>
                      <input id={`start-${day}`} type="time" value={draft.start} onChange={(e) => setDrafts({ ...drafts, [day]: { ...draft, start: e.target.value } })} className={field} />
                      <span className="text-slate-500">to</span>
                      <label className="sr-only" htmlFor={`end-${day}`}>
                        End time for {DAY_NAMES[day]}
                      </label>
                      <input id={`end-${day}`} type="time" value={draft.end} onChange={(e) => setDrafts({ ...drafts, [day]: { ...draft, end: e.target.value } })} className={field} />
                      <Button variant="secondary" onClick={() => addSlot(day)}>
                        Add slot
                      </Button>
                    </div>
                    {dayErrors[day] && (
                      <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                        {dayErrors[day]}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold">Days or slots you are unavailable</h2>
        <p className="mb-4 text-sm text-slate-600">Block a whole date (leave the times empty) or a single time range.</p>

        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="block-date" className="mb-1 block text-xs font-semibold text-slate-500">
              Date
            </label>
            <input id="block-date" type="date" min={todayLocalKey()} value={blockDraft.date} onChange={(e) => setBlockDraft({ ...blockDraft, date: e.target.value })} className={field} />
          </div>
          <div>
            <label htmlFor="block-start" className="mb-1 block text-xs font-semibold text-slate-500">
              From (optional)
            </label>
            <input id="block-start" type="time" value={blockDraft.start} onChange={(e) => setBlockDraft({ ...blockDraft, start: e.target.value })} className={field} />
          </div>
          <div>
            <label htmlFor="block-end" className="mb-1 block text-xs font-semibold text-slate-500">
              To (optional)
            </label>
            <input id="block-end" type="time" value={blockDraft.end} onChange={(e) => setBlockDraft({ ...blockDraft, end: e.target.value })} className={field} />
          </div>
          <Button variant="secondary" onClick={addBlocked}>
            Block
          </Button>
        </div>
        {blockError && (
          <p role="alert" className="mt-2 text-xs font-medium text-red-600">
            {blockError}
          </p>
        )}

        {blocked.length > 0 && (
          <ul className="mt-4 space-y-2">
            {blocked.map((b) => (
              <li key={b.date} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                <span>
                  <span className="font-medium">{formatDate(b.date)}</span>
                  <span className="text-slate-500"> — {b.slots.length === 0 ? 'whole day' : b.slots.map(formatSlot).join(', ')}</span>
                </span>
                <button type="button" onClick={() => setBlocked(blocked.filter((x) => x.date !== b.date))} className="text-sm font-medium text-red-600 hover:underline">
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="flex items-center gap-3">
        <Button onClick={save} loading={saving}>
          Save availability
        </Button>
        <p className="text-xs text-slate-500">Changes apply to new requests only. Existing bookings are never moved.</p>
      </div>
    </div>
  );
}
