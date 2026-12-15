import type { ReactNode } from 'react';
import { getSession } from '@/lib/auth';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';

/** Shared layout for all public pages. */
export default async function PublicLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  return (
    <>
      <Navbar session={session} />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
      <Footer />
    </>
  );
}
