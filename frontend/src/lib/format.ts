import type { ApprovalStatus, RateUnit, RequestStatus } from '@/types';

const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY ?? 'INR';

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: CURRENCY, maximumFractionDigits: 0 }).format(amount);
}

export function formatRate(rateUnit: RateUnit, baseRate: number): string {
  switch (rateUnit) {
    case 'FIXED':
      return `${formatMoney(baseRate)} fixed`;
    case 'PER_HOUR':
      return `${formatMoney(baseRate)} / hour`;
    case 'INSPECTION_REQUIRED':
      return baseRate > 0 ? `Inspection required (from ${formatMoney(baseRate)})` : 'Inspection required';
  }
}

/** "2026-12-15" -> "Tue, 15 Dec 2026" (parsed as UTC so it never shifts a day). */
export function formatDate(dateKey: string): string {
  const d = new Date(`${dateKey}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return dateKey;
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function to12h(time: string): string {
  const [h = '0', m = '00'] = time.split(':');
  const hour = Number(h);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  return `${hour % 12 === 0 ? 12 : hour % 12}:${m} ${suffix}`;
}

/** "09:00-11:00" -> "9:00 AM – 11:00 AM" */
export function formatSlot(slot: string): string {
  const [start = '', end = ''] = slot.split('-');
  return `${to12h(start)} – ${to12h(end)}`;
}

export const STATUS_LABEL: Record<RequestStatus, string> = {
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const APPROVAL_LABEL: Record<ApprovalStatus, string> = {
  PENDING: 'Pending approval',
  APPROVED: 'Approved',
  SUSPENDED: 'Suspended',
};

export function todayLocalKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function positiveInt(value: string | undefined, fallback = 1): number {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}
