import type { Metadata } from 'next';
import { getProviderAvailability } from '@/lib/data';
import { PageHeader } from '@/components/ui/Card';
import { AvailabilityEditor } from '@/components/provider-dashboard/AvailabilityEditor';

export const metadata: Metadata = { title: 'Availability', description: 'Set your weekly working hours and days off.' };

export default async function AvailabilityPage() {
  const availability = await getProviderAvailability();
  return (
    <div className="max-w-3xl">
      <PageHeader title="Availability" description="Customers can only book the slots you define here." />
      <AvailabilityEditor initial={availability} />
    </div>
  );
}
