import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getProvider } from '@/lib/data';
import { DAY_SHORT, formatRate } from '@/lib/format';
import { BookingForm } from '@/components/providers/BookingForm';
import { ProviderAvatar } from '@/components/providers/ProviderAvatar';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/Feedback';

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const provider = await getProvider(id);
  if (!provider) return { title: 'Provider not found' };
  return {
    title: provider.displayName,
    description: provider.bio ? provider.bio.slice(0, 155) : `Book ${provider.displayName} on ServiceConnect.`,
  };
}

export default async function ProviderDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  const [provider, session] = await Promise.all([getProvider(id), getSession()]);
  if (!provider) notFound();

  const addr = session?.user.address;
  const defaultAddress = [addr?.street, addr?.city, addr?.state, addr?.postalCode].filter(Boolean).join(', ');

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_420px]">
      <div className="space-y-6">
        <Card>
          <div className="flex items-start gap-4">
            <ProviderAvatar name={provider.displayName} url={provider.profileImageUrl} size={72} />
            <div className="min-w-0">
              <h1 className="text-2xl font-bold">{provider.displayName}</h1>
              <p className="text-sm text-slate-600">
                {provider.experienceYears} {provider.experienceYears === 1 ? 'year' : 'years'} of experience
              </p>
              {provider.serviceAreas.length > 0 && <p className="mt-1 text-sm capitalize text-slate-600">Serves: {provider.serviceAreas.join(', ')}</p>}
            </div>
          </div>
          {provider.bio && <p className="mt-4 whitespace-pre-line text-slate-700">{provider.bio}</p>}
          {provider.workingDays.length > 0 && (
            <p className="mt-4 text-sm text-slate-600">
              <span className="font-semibold">Works:</span> {provider.workingDays.map((d) => DAY_SHORT[d]).join(', ')}
            </p>
          )}
        </Card>

        <section aria-labelledby="services-heading">
          <h2 id="services-heading" className="mb-3 text-lg font-semibold">
            Services offered
          </h2>
          {provider.services.length === 0 ? (
            <EmptyState title="No active services" description="This provider has not published any services yet." />
          ) : (
            <ul className="space-y-3">
              {provider.services.map((s) => (
                <li key={s.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">{s.title}</h3>
                      <p className="text-xs text-slate-500">{s.category.name}</p>
                    </div>
                    <p className="text-sm font-semibold text-brand-700">{formatRate(s.rateUnit, s.baseRate)}</p>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{s.description}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside>
        <div className="lg:sticky lg:top-24">
          <BookingForm
            providerId={provider.id}
            providerName={provider.displayName}
            services={provider.services}
            viewerRole={session?.user.role ?? null}
            defaultAddress={defaultAddress}
          />
        </div>
      </aside>
    </div>
  );
}
