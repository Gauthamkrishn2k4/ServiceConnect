import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession, ROLE_HOME } from '@/lib/auth';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { Card } from '@/components/ui/Card';

export const metadata: Metadata = { title: 'Create an account', description: 'Join ServiceConnect as a customer or a service provider.' };

export default async function RegisterPage() {
  const session = await getSession();
  if (session) redirect(ROLE_HOME[session.user.role]);

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <h1 className="mb-1 text-2xl font-bold">Create your account</h1>
        <p className="mb-6 text-sm text-slate-600">It only takes a minute.</p>
        <RegisterForm />
      </Card>
    </div>
  );
}
