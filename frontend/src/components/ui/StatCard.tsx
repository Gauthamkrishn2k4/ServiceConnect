import Link from 'next/link';

interface StatCardProps {
  label: string;
  value: number;
  tone?: 'default' | 'amber' | 'sky' | 'indigo' | 'emerald';
  href?: string;
}

const tones = {
  default: 'text-slate-900',
  amber: 'text-amber-600',
  sky: 'text-sky-600',
  indigo: 'text-indigo-600',
  emerald: 'text-emerald-600',
} as const;

export function StatCard({ label, value, tone = 'default', href }: StatCardProps) {
  const body = (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-1 text-3xl font-bold ${tones[tone]}`}>{value}</p>
    </div>
  );
  return href ? (
    <Link href={href} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}
