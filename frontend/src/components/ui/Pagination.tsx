import Link from 'next/link';
import type { PageMeta } from '@/types';

interface PaginationProps {
  meta: PageMeta;
  basePath: string;
  /** Other query params to keep (page is managed here). */
  params?: Record<string, string | undefined>;
}

function href(basePath: string, params: Record<string, string | undefined>, page: number): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
  if (page > 1) sp.set('page', String(page));
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function Pagination({ meta, basePath, params = {} }: PaginationProps) {
  if (meta.totalPages <= 1) return null;
  const linkClass = 'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-100';
  const disabledClass = 'rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-sm text-slate-400';

  return (
    <nav aria-label="Pagination" className="mt-6 flex items-center justify-between gap-3">
      {meta.page > 1 ? (
        <Link href={href(basePath, params, meta.page - 1)} className={linkClass} rel="prev">
          ← Previous
        </Link>
      ) : (
        <span className={disabledClass}>← Previous</span>
      )}
      <p className="text-sm text-slate-600">
        Page {meta.page} of {meta.totalPages} · {meta.total} total
      </p>
      {meta.page < meta.totalPages ? (
        <Link href={href(basePath, params, meta.page + 1)} className={linkClass} rel="next">
          Next →
        </Link>
      ) : (
        <span className={disabledClass}>Next →</span>
      )}
    </nav>
  );
}
