import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { requireSession } from '@/lib/auth';
import { getRequest } from '@/lib/data';
import { formatDate, formatRate, formatSlot } from '@/lib/format';
import { RequestActions } from '@/components/requests/RequestActions';
import { StatusTimeline } from '@/components/requests/StatusTimeline';
import { StatusBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';

export const metadata: Metadata = { title: 'Request details', description: 'Status and details of a service request.' };

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[160px_1fr]">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900">{children}</dd>
    </div>
  );
}

/** Shared by customers, providers and admins; the API decides who may actually see the request. */
export default async function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await requireSession();
  const request = await getRequest(id);

  const back = user.role === 'CUSTOMER' ? '/dashboard/customer/requests' : user.role === 'PROVIDER' ? '/dashboard/provider/requests' : '/dashboard/admin/requests';

  return (
    <div className="max-w-3xl space-y-6">
      <Link href={back} className="text-sm font-medium text-brand-700 hover:underline">
        ← Back to requests
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{request.service.title}</h1>
          <p className="text-sm text-slate-500">Reference {request.requestReference}</p>
        </div>
        <StatusBadge status={request.status} />
      </div>

      <Card>
        <dl className="divide-y divide-slate-100">
          <Row label="Date">{formatDate(request.requestedDate)}</Row>
          <Row label="Time slot">{formatSlot(request.requestedTimeSlot)}</Row>
          <Row label="Category">{request.service.categoryName}</Row>
          <Row label="Rate">{formatRate(request.service.rateUnit, request.service.baseRate)}</Row>
          <Row label="Service address">{request.serviceAddress}</Row>
          <Row label="Problem description">
            <span className="whitespace-pre-line">{request.problemDescription}</span>
          </Row>
          {user.role !== 'CUSTOMER' && (
            <Row label="Customer">
              {request.customer.name}
              {request.customer.phone && <span className="block text-slate-600">{request.customer.phone}</span>}
            </Row>
          )}
          {user.role !== 'PROVIDER' && (
            <Row label="Provider">
              {request.provider.name}
              {request.provider.phone && <span className="block text-slate-600">{request.provider.phone}</span>}
            </Row>
          )}
        </dl>
        <p className="mt-2 text-xs text-slate-500">Phone numbers are shared only after a request has been accepted. No payment is processed on this platform.</p>
      </Card>

      <RequestActions requestId={request.id} status={request.status} viewer={user.role} />

      <Card>
        <h2 className="mb-4 text-lg font-semibold">Status history</h2>
        <StatusTimeline history={request.statusHistory} />
      </Card>
    </div>
  );
}
