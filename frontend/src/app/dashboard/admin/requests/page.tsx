import type { Metadata } from 'next';
import type { RequestStatus } from '@/types';
import { REQUEST_STATUSES } from '@/types';
import { firstParam, positiveInt } from '@/lib/format';
import { getAdminRequests } from '@/lib/data';
import { RequestList } from '@/components/requests/RequestList';
import { StatusFilter } from '@/components/requests/StatusFilter';
import { PageHeader } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';

export const metadata: Metadata = { title: 'All requests', description: 'Every service request on the platform.' };

export default async function AdminRequestsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const raw = firstParam(sp.status);
  const status = REQUEST_STATUSES.find((s) => s === raw) as RequestStatus | undefined;
  const q = firstParam(sp.q);
  const page = positiveInt(firstParam(sp.page));
  const result = await getAdminRequests({ status, q, page, limit: 15 });

  return (
    <div>
      <PageHeader title="Service requests" description="Read-only overview of all requests and their statuses." />
      <form method="get" role="search" className="mb-4 flex flex-wrap items-end gap-3">
        {status && <input type="hidden" name="status" value={status} />}
        <div>
          <label htmlFor="q" className="mb-1 block text-xs font-semibold text-slate-500">Reference</label>
          <input id="q" name="q" defaultValue={q} maxLength={40} placeholder="SC-2026…" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
        </div>
        <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
          Search
        </button>
      </form>
      <StatusFilter basePath="/dashboard/admin/requests" active={status} extra={{ q }} />
      <RequestList requests={result.items} viewer="ADMIN" emptyTitle="No requests found" />
      <Pagination meta={result.meta} basePath="/dashboard/admin/requests" params={{ status, q }} />
    </div>
  );
}
