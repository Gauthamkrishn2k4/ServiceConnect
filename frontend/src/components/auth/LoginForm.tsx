'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ApiClientError } from '@/lib/http';
import { errorMessage } from '@/lib/api-client';
import { authService } from '@/lib/services';
import { fieldErrors, loginSchema } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Feedback';

/** Only allow same-site relative redirects after login (prevents open-redirect abuse). */
function safeNext(next: string | undefined): string | null {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return null;
  return next;
}

export function LoginForm({ next, expired }: { next?: string; expired?: boolean }) {
  const router = useRouter();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerError(null);
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const user = await authService.login(parsed.data);
      const home = { CUSTOMER: '/dashboard/customer', PROVIDER: '/dashboard/provider', ADMIN: '/dashboard/admin' }[user.role];
      router.replace(safeNext(next) ?? home);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.fieldErrors.length > 0) setErrors(err.fieldMap);
      setServerError(errorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {expired && !serverError && <Alert tone="info">Your session has expired. Please log in again.</Alert>}
      {serverError && <Alert tone="error">{serverError}</Alert>}
      <Input
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        value={values.email}
        onChange={(e) => setValues({ ...values, email: e.target.value })}
        error={errors.email}
      />
      <Input
        id="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        value={values.password}
        onChange={(e) => setValues({ ...values, password: e.target.value })}
        error={errors.password}
      />
      <Button type="submit" loading={submitting} className="w-full">
        Log in
      </Button>
      <p className="text-center text-sm text-slate-600">
        New to ServiceConnect?{' '}
        <Link href="/register" className="font-semibold text-brand-700 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
