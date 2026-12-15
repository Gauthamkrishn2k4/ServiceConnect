import type { Metadata } from 'next';
import Link from 'next/link';
import { getProviderDashboard } from '@/lib/data';
import { RequestList } from '@/components/requests/RequestList';
import { PageHeader } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';

export const metadata: Metadata = { title: 'Provider dashboard', description: 'New requests and today’s appointments.' };

export default async function ProviderDashboard() {
  const { counts, pending, todayAppointments, inProgress } = await getProviderDashboard();

  return (
    <div className="space-y-8">
      <PageHeader title="Provider dashboard" description="Your incoming work at a glance." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="New requests" value={counts.pending} tone="amber" href="/dashboard/provider/requests?status=PENDING" />
        <StatCard label="Today's appointments" value={counts.todayAccepted} tone="sky" />
        <StatCard label="In progress" value={counts.inProgress} tone="indigo" href="/dashboard/provider/requests?status=IN_PROGRESS" />
        <StatCard label="Completed jobs" value={counts.completed} tone="emerald" href="/dashboard/provider/requests?status=COMPLETED" />
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">New requests</h2>
        <RequestList requests={pending} viewer="PROVIDER" emptyTitle="No pending requests" emptyDescription="New booking requests will appear here." />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Today&apos;s accepted appointments</h2>
        <RequestList requests={todayAppointments} viewer="PROVIDER" emptyTitle="Nothing scheduled for today" />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Jobs in progress</h2>
        <RequestList requests={inProgress} viewer="PROVIDER" emptyTitle="No jobs in progress" />
      </section>

      <p className="text-sm text-slate-500">
        Keep your <Link href="/dashboard/provider/availability" className="font-semibold text-brand-700 hover:underline">availability</Link> up to date so customers can only pick slots you can actually work.
      </p>
    </div>
  );
}
