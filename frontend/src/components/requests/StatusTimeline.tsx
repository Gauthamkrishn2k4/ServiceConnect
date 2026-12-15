import type { StatusHistoryItem } from '@/types';
import { formatDateTime, STATUS_LABEL } from '@/lib/format';
import { StatusBadge } from '@/components/ui/Badge';

const ROLE_LABEL = { CUSTOMER: 'Customer', PROVIDER: 'Provider', ADMIN: 'Admin' } as const;

export function StatusTimeline({ history }: { history: StatusHistoryItem[] }) {
  return (
    <ol className="space-y-4 border-l-2 border-slate-200 pl-5">
      {history.map((h, i) => (
        <li key={`${h.status}-${h.at}-${i}`} className="relative">
          <span aria-hidden="true" className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white bg-brand-600" />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={h.status} />
            <span className="text-xs text-slate-500">
              {formatDateTime(h.at)} · by {ROLE_LABEL[h.changedByRole]}
            </span>
          </div>
          {h.note && (
            <p className="mt-1 text-sm text-slate-700">
              <span className="sr-only">{STATUS_LABEL[h.status]} note: </span>
              {h.note}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
