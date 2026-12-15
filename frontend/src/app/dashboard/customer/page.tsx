import type { Metadata } from 'next';
import Link from 'next/link';
import { getCustomerDashboard } from '@/lib/data';
import { RequestList } from '@/components/requests/RequestList';
import { buttonClass } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';

export const metadata: Metadata = { title: 'Customer dashboard', description: 'Your service requests at a glance.' };

export default async function CustomerDashboard() {
  const { counts, recent } = await getCustomerDashboard();

  return (
    <div>
      <PageHeader
        title="My dashboard"
        description="Track your service requests."
        action={
          <Link href="/providers" className={buttonClass('primary')}>
            Book a service
          </Link>
        }
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Pending" value={counts.pending} tone="amber" href="/dashboard/customer/requests?status=PENDING" />
        <StatCard label="Accepted" value={counts.accepted} tone="sky" href="/dashboard/customer/requests?status=ACCEPTED" />
        <StatCard label="In progress" value={counts.inProgress} tone="indigo" href="/dashboard/customer/requests?status=IN_PROGRESS" />
        <StatCard label="Completed" value={counts.completed} tone="emerald" href="/dashboard/customer/requests?status=COMPLETED" />
      </div>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Recent requests</h2>
        <Link href="/dashboard/customer/requests" className="text-sm font-semibold text-brand-700 hover:underline">
          View all ({counts.total})
        </Link>
      </div>
      <RequestList requests={recent} viewer="CUSTOMER" emptyTitle="You haven't made a request yet" emptyDescription="Find a provider and book your first service." />
    </div>
  );
}
