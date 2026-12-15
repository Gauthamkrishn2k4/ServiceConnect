import Link from 'next/link';
import type { Metadata } from 'next';
import { getCategories } from '@/lib/data';
import { buttonClass } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';

export const metadata: Metadata = {
  title: 'ServiceConnect — trusted local home services',
  description: 'Browse service categories, compare local professionals and book an appointment in minutes.',
};

const STEPS = [
  { title: 'Browse', text: 'Pick a category or search by service, name or area.' },
  { title: 'Request', text: 'Choose an available time slot and describe the job.' },
  { title: 'Track', text: 'Follow your request from pending to completed.' },
];

export default async function HomePage() {
  const categories = await getCategories();

  return (
    <div className="space-y-14">
      <section className="rounded-2xl bg-gradient-to-br from-brand-700 to-brand-500 px-6 py-12 text-white sm:px-12 sm:py-16">
        <h1 className="max-w-2xl text-3xl font-bold leading-tight sm:text-5xl">Trusted help for every job around your home</h1>
        <p className="mt-4 max-w-xl text-brand-50">Plumbers, electricians, cleaners and more — vetted by our team and ready to book.</p>
        <form action="/providers" role="search" className="mt-8 flex max-w-xl flex-col gap-2 sm:flex-row">
          <label htmlFor="home-search" className="sr-only">
            Search for a service or provider
          </label>
          <input
            id="home-search"
            name="q"
            maxLength={80}
            placeholder="Try “plumbing”, “AC repair” or a provider name"
            className="w-full rounded-lg px-4 py-3 text-slate-900 placeholder:text-slate-400"
          />
          <button type="submit" className="rounded-lg bg-slate-900 px-6 py-3 font-semibold text-white hover:bg-slate-800">
            Search
          </button>
        </form>
      </section>

      <section aria-labelledby="categories-heading">
        <div className="mb-4 flex items-end justify-between">
          <h2 id="categories-heading" className="text-xl font-bold">
            Browse by category
          </h2>
          <Link href="/providers" className="text-sm font-semibold text-brand-700 hover:underline">
            View all providers →
          </Link>
        </div>
        {categories.length === 0 ? (
          <EmptyState title="No categories available yet" description="Please check back soon." />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/providers?category=${c.id}`}
                  className="block h-full rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-md"
                >
                  <h3 className="font-semibold text-slate-900">{c.name}</h3>
                  {c.description && <p className="mt-1 text-sm text-slate-600">{c.description}</p>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="how-heading">
        <h2 id="how-heading" className="mb-4 text-xl font-bold">
          How it works
        </h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-xl border border-slate-200 bg-white p-5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-800">{i + 1}</span>
              <h3 className="mt-3 font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <h2 className="text-xl font-bold">Are you a service professional?</h2>
        <p className="mt-1 text-slate-600">List your services, set your hours and receive booking requests.</p>
        <Link href="/register" className={buttonClass('primary', 'mt-4')}>
          Join as a provider
        </Link>
      </section>
    </div>
  );
}
