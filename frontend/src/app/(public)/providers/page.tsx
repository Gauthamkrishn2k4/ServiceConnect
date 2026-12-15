import type { Metadata } from 'next';
import { firstParam, positiveInt } from '@/lib/format';
import { getCategories, getProviders } from '@/lib/data';
import { ProviderCard } from '@/components/providers/ProviderCard';
import { ProviderFilters } from '@/components/providers/ProviderFilters';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState } from '@/components/ui/Feedback';
import { PageHeader } from '@/components/ui/Card';

export const metadata: Metadata = {
  title: 'Find service providers',
  description: 'Search approved local professionals by service, category, area and availability.',
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ProvidersPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const filters = {
    q: firstParam(sp.q),
    category: firstParam(sp.category),
    area: firstParam(sp.area),
    date: firstParam(sp.date),
    sort: firstParam(sp.sort),
  };
  const page = positiveInt(firstParam(sp.page));

  const [categories, result] = await Promise.all([getCategories(), getProviders({ ...filters, page, limit: 12 })]);
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div>
      <PageHeader title="Find a service provider" description="Only approved, active professionals are listed." />
      <ProviderFilters categories={categories} initial={filters} />

      <p className="mb-4 mt-6 text-sm text-slate-600" aria-live="polite">
        {result.meta.total} {result.meta.total === 1 ? 'provider' : 'providers'} found
      </p>

      {result.items.length === 0 ? (
        <EmptyState
          title="No providers match your search"
          description={hasFilters ? 'Try removing a filter or searching for a broader service or area.' : 'No approved providers are available yet. Please check back soon.'}
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {result.items.map((p) => (
            <ProviderCard key={p.id} provider={p} categories={categories} />
          ))}
        </ul>
      )}

      <Pagination meta={result.meta} basePath="/providers" params={filters} />
    </div>
  );
}
