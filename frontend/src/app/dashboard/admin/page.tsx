import type { Metadata } from 'next';
import { getAdminDashboard } from '@/lib/data';
import { REQUEST_STATUSES } from '@/types';
import { STATUS_LABEL } from '@/lib/format';
import { Card, PageHeader } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';

export const metadata: Metadata = { title: 'Admin dashboard', description: 'Platform statistics.' };

export default async function AdminDashboard() {
  const { totals, requestsByStatus, providersByApproval } = await getAdminDashboard();

  return (
    <div className="space-y-8">
      <PageHeader title="Platform overview" description="Live counts from the database." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Customers" value={totals.customers} href="/dashboard/admin/users?role=CUSTOMER" />
        <StatCard label="Providers" value={totals.providers} href="/dashboard/admin/users?role=PROVIDER" />
        <StatCard label="Active service listings" value={totals.activeListings} />
        <StatCard label="Service requests" value={totals.requests} href="/dashboard/admin/requests" />
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Requests by status</h2>
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {REQUEST_STATUSES.map((s) => (
            <StatCard key={s} label={STATUS_LABEL[s]} value={requestsByStatus[s]} href={`/dashboard/admin/requests?status=${s}`} />
          ))}
        </div>
      </section>

      <Card>
        <h2 className="mb-3 text-lg font-semibold">Provider review queue</h2>
        <p className="text-sm text-slate-600">
          <strong>{providersByApproval.PENDING}</strong> awaiting approval · <strong>{providersByApproval.APPROVED}</strong> approved · <strong>{providersByApproval.SUSPENDED}</strong> suspended
        </p>
      </Card>
    </div>
  );
}
