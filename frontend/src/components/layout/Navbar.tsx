import Link from 'next/link';
import type { SessionData } from '@/types';
import { ROLE_HOME } from '@/lib/auth';
import { buttonClass } from '@/components/ui/Button';
import { LogoutButton } from './LogoutButton';

export function Navbar({ session }: { session: SessionData | null }) {
  const links = (
    <>
      <Link href="/providers" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
        Find providers
      </Link>
      {session ? (
        <>
          <Link href={ROLE_HOME[session.user.role]} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
            Dashboard
          </Link>
          <LogoutButton />
        </>
      ) : (
        <>
          <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
            Log in
          </Link>
          <Link href="/register" className={buttonClass('primary')}>
            Sign up
          </Link>
        </>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-brand-700">
          <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            S
          </span>
          ServiceConnect
        </Link>

        {/* Desktop */}
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links}
        </nav>

        {/* Mobile: native <details> keeps this a Server Component with no JS needed */}
        <details className="group relative md:hidden">
          <summary className="flex cursor-pointer list-none items-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium">
            Menu
          </summary>
          <nav
            aria-label="Main mobile"
            className="absolute right-0 mt-2 flex w-56 flex-col gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-lg"
          >
            {links}
          </nav>
        </details>
      </div>
    </header>
  );
}
