import type { ReactNode } from 'react';
import Link from 'next/link';
import { requireSession, ROLE_HOME } from '@/lib/auth';
import { DashboardNav } from '@/components/layout/DashboardNav';
import { LogoutButton } from '@/components/layout/LogoutButton';
import { Alert } from '@/components/ui/Feedback';

/** Shared shell for every role dashboard. Requires a valid session; role pages add their own role guard. */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, provider } = await requireSession();

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="text-lg font-bold text-brand-700">
            ServiceConnect
          </Link>
          <div className="flex items-center gap-3">
            <Link href={ROLE_HOME[user.role]} className="hidden text-sm text-slate-600 sm:block">
              {user.name} · <span className="capitalize">{user.role.toLowerCase()}</span>
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[220px_1fr]">
        <aside>
          <DashboardNav role={user.role} />
        </aside>
        <main className="min-w-0">
          {user.role === 'PROVIDER' && provider && provider.approvalStatus !== 'APPROVED' && (
            <div className="mb-6">
              <Alert tone={provider.approvalStatus === 'SUSPENDED' ? 'error' : 'warning'}>
                {provider.approvalStatus === 'PENDING'
                  ? 'Your provider account is awaiting administrator approval. You can complete your profile, services and availability now; you will appear in search once approved.'
                  : 'Your provider profile is suspended and hidden from customers. Contact support to resolve this.'}
              </Alert>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
