import Link from 'next/link';
import type { ProviderCardData, ServiceCategory } from '@/types';
import { formatRate } from '@/lib/format';
import { ProviderAvatar } from './ProviderAvatar';

export function ProviderCard({ provider, categories }: { provider: ProviderCardData; categories: ServiceCategory[] }) {
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const chips = [...new Set(provider.services.map((s) => categoryName.get(s.categoryId)).filter(Boolean))] as string[];

  return (
    <li>
      <Link
        href={`/providers/${provider.id}`}
        className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
      >
        <div className="flex items-center gap-3">
          <ProviderAvatar name={provider.displayName} url={provider.profileImageUrl} size={48} />
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-slate-900">{provider.displayName}</h3>
            <p className="text-xs text-slate-500">
              {provider.experienceYears} {provider.experienceYears === 1 ? 'year' : 'years'} experience
            </p>
          </div>
        </div>

        {provider.bio && <p className="mt-3 line-clamp-2 text-sm text-slate-600">{provider.bio}</p>}

        {chips.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <span key={c} className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-800">
                {c}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto pt-4">
          {provider.services[0] ? (
            <p className="text-sm text-slate-700">
              <span className="font-medium">{provider.services[0].title}</span>
              <span className="text-slate-500"> · {formatRate(provider.services[0].rateUnit, provider.services[0].baseRate)}</span>
            </p>
          ) : (
            <p className="text-sm text-slate-500">No services listed yet</p>
          )}
          {provider.serviceAreas.length > 0 && (
            <p className="mt-1 truncate text-xs capitalize text-slate-500">Serves: {provider.serviceAreas.join(', ')}</p>
          )}
        </div>
      </Link>
    </li>
  );
}
