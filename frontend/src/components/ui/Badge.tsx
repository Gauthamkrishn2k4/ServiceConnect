import type { AccountStatus, ApprovalStatus, RequestStatus } from '@/types';
import { APPROVAL_LABEL, STATUS_LABEL } from '@/lib/format';

const base = 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold';

const requestTones: Record<RequestStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  ACCEPTED: 'bg-sky-100 text-sky-800',
  IN_PROGRESS: 'bg-indigo-100 text-indigo-800',
  COMPLETED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-red-100 text-red-800',
  CANCELLED: 'bg-slate-200 text-slate-700',
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  return <span className={`${base} ${requestTones[status]}`}>{STATUS_LABEL[status]}</span>;
}

const approvalTones: Record<ApprovalStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-emerald-100 text-emerald-800',
  SUSPENDED: 'bg-red-100 text-red-800',
};

export function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  return <span className={`${base} ${approvalTones[status]}`}>{APPROVAL_LABEL[status]}</span>;
}

export function AccountBadge({ status }: { status: AccountStatus }) {
  const tone = status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800';
  return <span className={`${base} ${tone}`}>{status === 'ACTIVE' ? 'Active' : 'Suspended'}</span>;
}

export function ActiveBadge({ active }: { active: boolean }) {
  const tone = active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700';
  return <span className={`${base} ${tone}`}>{active ? 'Active' : 'Inactive'}</span>;
}
