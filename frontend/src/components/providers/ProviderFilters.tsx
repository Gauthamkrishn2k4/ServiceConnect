'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { ServiceCategory } from '@/types';
import { Button } from '@/components/ui/Button';

interface ProviderFiltersProps {
  categories: ServiceCategory[];
  initial: { q?: string; category?: string; area?: string; date?: string; sort?: string };
}

export function ProviderFilters({ categories, initial }: ProviderFiltersProps) {
  const router = useRouter();
  const [values, setValues] = useState({
    q: initial.q ?? '',
    category: initial.category ?? '',
    area: initial.area ?? '',
    date: initial.date ?? '',
    sort: initial.sort ?? 'name_asc',
  });

  function apply(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(values)) {
      if (v && !(k === 'sort' && v === 'name_asc')) sp.set(k, v.trim());
    }
    const qs = sp.toString();
    router.push(qs ? `/providers?${qs}` : '/providers');
  }

  function reset() {
    setValues({ q: '', category: '', area: '', date: '', sort: 'name_asc' });
    router.push('/providers');
  }

  const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';
  const label = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500';

  return (
    <form onSubmit={apply} role="search" aria-label="Search providers" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <label htmlFor="q" className={label}>
            Name or service
          </label>
          <input id="q" value={values.q} maxLength={80} onChange={(e) => setValues({ ...values, q: e.target.value })} placeholder="e.g. leak repair, Ravi" className={field} />
        </div>
        <div>
          <label htmlFor="category" className={label}>
            Category
          </label>
          <select id="category" value={values.category} onChange={(e) => setValues({ ...values, category: e.target.value })} className={field}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="area" className={label}>
            Service area
          </label>
          <input id="area" value={values.area} maxLength={60} onChange={(e) => setValues({ ...values, area: e.target.value })} placeholder="e.g. Kochi" className={field} />
        </div>
        <div>
          <label htmlFor="date" className={label}>
            Available on
          </label>
          <input id="date" type="date" value={values.date} onChange={(e) => setValues({ ...values, date: e.target.value })} className={field} />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <label htmlFor="sort" className={label}>
            Sort by
          </label>
          <select id="sort" value={values.sort} onChange={(e) => setValues({ ...values, sort: e.target.value })} className={field}>
            <option value="name_asc">Name (A–Z)</option>
            <option value="name_desc">Name (Z–A)</option>
          </select>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={reset}>
            Reset
          </Button>
          <Button type="submit">Search</Button>
        </div>
      </div>
    </form>
  );
}
