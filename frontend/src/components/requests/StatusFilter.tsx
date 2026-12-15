import Link from 'next/link';
import type { RequestStatus } from '@/types';
import { STATUS_LABEL } from '@/lib/format';
import { REQUEST_STATUSES } from '@/types';

/** Link-based filter tabs (server rendered, shareable URLs). */
export function StatusFilter({ basePath, active, extra = {} }: { basePath: string; active?: RequestStatus; extra?: Record<string, string | undefined> }) {
  const make = (status?: RequestStatus) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(extra)) if (v) sp.set(k, v);
    if (status) sp.set('status', status);
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const chip = (isActive: boolean) =>
    `rounded-full px-3 py-1 text-sm font-medium ${isActive ? 'bg-brand-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-100'}`;

  return (
    <nav aria-label="Filter by status" className="mb-4 flex flex-wrap gap-2">
      <Link href={make()} className={chip(!active)}>
        All
      </Link>
      {REQUEST_STATUSES.map((s) => (
        <Link key={s} href={make(s)} className={chip(active === s)}>
          {STATUS_LABEL[s]}
        </Link>
      ))}
    </nav>
  );
}
