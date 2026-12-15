'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ApiClientError } from '@/lib/http';
import { errorMessage } from '@/lib/api-client';
import { authService } from '@/lib/services';
import { fieldErrors, registerSchema } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Feedback';

type AccountType = 'CUSTOMER' | 'PROVIDER';

export function RegisterForm({ initialRole = 'CUSTOMER' }: { initialRole?: AccountType }) {
  const router = useRouter();
  const [values, setValues] = useState({ name: '', email: '', password: '', phone: '', role: initialRole });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerError(null);
    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const { phone, ...rest } = parsed.data;
      const user = await authService.register({ ...rest, ...(phone ? { phone } : {}) });
      router.replace(user.role === 'PROVIDER' ? '/dashboard/provider/profile' : '/dashboard/customer');
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.fieldErrors.length > 0) setErrors(err.fieldMap);
      setServerError(errorMessage(err));
      setSubmitting(false);
    }
  }

  const roleButton = (role: AccountType, title: string, text: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={values.role === role}
      onClick={() => setValues({ ...values, role })}
      className={`rounded-xl border p-3 text-left transition ${
        values.role === role ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-slate-300 bg-white hover:bg-slate-50'
      }`}
    >
      <span className="block text-sm font-semibold text-slate-900">{title}</span>
      <span className="block text-xs text-slate-500">{text}</span>
    </button>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {serverError && <Alert tone="error">{serverError}</Alert>}

      <div role="radiogroup" aria-label="Account type" className="grid grid-cols-2 gap-3">
        {roleButton('CUSTOMER', 'I need a service', 'Book trusted professionals')}
        {roleButton('PROVIDER', 'I offer services', 'List your work and get requests')}
      </div>

      <Input id="name" label="Full name" autoComplete="name" value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} error={errors.name} />
      <Input id="email" label="Email" type="email" autoComplete="email" value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} error={errors.email} />
      <Input
        id="phone"
        label="Phone (optional)"
        type="tel"
        autoComplete="tel"
        value={values.phone}
        onChange={(e) => setValues({ ...values, phone: e.target.value })}
        error={errors.phone}
        hint="Shared with the other party only after a request is accepted."
      />
      <Input
        id="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        value={values.password}
        onChange={(e) => setValues({ ...values, password: e.target.value })}
        error={errors.password}
        hint="At least 8 characters with a letter and a number."
      />

      {values.role === 'PROVIDER' && (
        <Alert tone="info">Provider accounts are reviewed by an administrator before they appear in search results.</Alert>
      )}

      <Button type="submit" loading={submitting} className="w-full">
        Create account
      </Button>
      <p className="text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
