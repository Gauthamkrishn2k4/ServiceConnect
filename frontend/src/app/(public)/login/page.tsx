import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession, ROLE_HOME } from '@/lib/auth';
import { firstParam } from '@/lib/format';
import { LoginForm } from '@/components/auth/LoginForm';
import { Card } from '@/components/ui/Card';

export const metadata: Metadata = { title: 'Log in', description: 'Log in to manage your ServiceConnect requests.' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const session = await getSession();
  if (session) redirect(ROLE_HOME[session.user.role]);

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <h1 className="mb-1 text-2xl font-bold">Welcome back</h1>
        <p className="mb-6 text-sm text-slate-600">Log in to your account.</p>
        <LoginForm next={firstParam(sp.next)} expired={firstParam(sp.expired) === '1'} />
      </Card>
    </div>
  );
}
