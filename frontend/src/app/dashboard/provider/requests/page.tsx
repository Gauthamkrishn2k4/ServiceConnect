import type { Metadata } from 'next';
import type { RequestStatus } from '@/types';
import { REQUEST_STATUSES } from '@/types';
import { firstParam, positiveInt } from '@/lib/format';
import { getProviderRequests } from '@/lib/data';
import { RequestList } from '@/components/requests/RequestList';
import { StatusFilter } from '@/components/requests/StatusFilter';
import { PageHeader } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';

export const metadata: Metadata = { title: 'Requests', description: 'Requests assigned to you.' };

export default async function ProviderRequestsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const raw = firstParam(sp.status);
  const status = REQUEST_STATUSES.find((s) => s === raw) as RequestStatus | undefined;
  const page = positiveInt(firstParam(sp.page));
  const result = await getProviderRequests({ status, page, limit: 10 });

  return (
    <div>
      <PageHeader title="Requests" description="Accept, reject and progress the jobs assigned to you." />
      <StatusFilter basePath="/dashboard/provider/requests" active={status} />
      <RequestList requests={result.items} viewer="PROVIDER" emptyTitle="No requests found" emptyDescription={status ? 'Try a different status filter.' : 'Requests from customers will appear here.'} />
      <Pagination meta={result.meta} basePath="/dashboard/provider/requests" params={{ status }} />
    </div>
  );
}
