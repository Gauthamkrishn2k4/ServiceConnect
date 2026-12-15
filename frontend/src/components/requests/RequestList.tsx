import Link from 'next/link';
import type { Role, ServiceRequest } from '@/types';
import { formatDate, formatSlot } from '@/lib/format';
import { StatusBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/Feedback';

interface RequestListProps {
  requests: ServiceRequest[];
  /** Decides which counterpart is shown as the "other party". */
  viewer: Role;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function RequestList({ requests, viewer, emptyTitle = 'No requests yet', emptyDescription }: RequestListProps) {
  if (requests.length === 0) return <EmptyState title={emptyTitle} description={emptyDescription} />;

  return (
    <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {requests.map((r) => {
        const otherParty = viewer === 'CUSTOMER' ? r.provider.name : viewer === 'PROVIDER' ? r.customer.name : `${r.customer.name} → ${r.provider.name}`;
        return (
          <li key={r.id}>
            <Link
              href={`/dashboard/requests/${r.id}`}
              className="flex flex-col gap-2 px-4 py-3 hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{r.service.title}</p>
                <p className="truncate text-xs text-slate-500">
                  {r.requestReference} · {otherParty}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <p className="text-sm text-slate-700">
                  {formatDate(r.requestedDate)}
                  <span className="block text-xs text-slate-500 sm:text-right">{formatSlot(r.requestedTimeSlot)}</span>
                </p>
                <StatusBadge status={r.status} />
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
