import type { Metadata } from 'next';
import { firstParam, positiveInt } from '@/lib/format';
import { getCategories, getProviderListings } from '@/lib/data';
import { PageHeader } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { ServicesManager } from '@/components/provider-dashboard/ServicesManager';

export const metadata: Metadata = { title: 'My services', description: 'Manage the services you offer.' };

export default async function ProviderServicesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const page = positiveInt(firstParam(sp.page));
  const [listings, categories] = await Promise.all([getProviderListings({ page, limit: 20 }), getCategories()]);

  return (
    <div className="max-w-3xl">
      <PageHeader title="My services" description="Add, edit and deactivate the services customers can book." />
      <ServicesManager listings={listings.items} categories={categories} />
      <Pagination meta={listings.meta} basePath="/dashboard/provider/services" />
    </div>
  );
}
