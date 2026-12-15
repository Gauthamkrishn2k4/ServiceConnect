import type { Metadata } from 'next';
import type { RequestStatus } from '@/types';
import { REQUEST_STATUSES } from '@/types';
import { firstParam, positiveInt } from '@/lib/format';
import { getMyRequests } from '@/lib/data';
import { RequestList } from '@/components/requests/RequestList';
import { StatusFilter } from '@/components/requests/StatusFilter';
import { PageHeader } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';

export const metadata: Metadata = { title: 'My requests', description: 'Your service request history.' };

export default async function CustomerRequestsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const raw = firstParam(sp.status);
  const status = REQUEST_STATUSES.find((s) => s === raw) as RequestStatus | undefined;
  const page = positiveInt(firstParam(sp.page));
  const result = await getMyRequests({ status, page, limit: 10 });

  return (
    <div>
      <PageHeader title="My requests" description="Your full request history." />
      <StatusFilter basePath="/dashboard/customer/requests" active={status} />
      <RequestList requests={result.items} viewer="CUSTOMER" emptyTitle="No requests found" emptyDescription={status ? 'Try a different status filter.' : undefined} />
      <Pagination meta={result.meta} basePath="/dashboard/customer/requests" params={{ status }} />
    </div>
  );
}
