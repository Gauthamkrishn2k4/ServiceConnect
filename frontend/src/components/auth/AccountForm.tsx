'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { User } from '@/types';
import { ApiClientError } from '@/lib/http';
import { errorMessage } from '@/lib/api-client';
import { authService } from '@/lib/services';
import { accountSchema, fieldErrors } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Feedback';

export function AccountForm({ user }: { user: User }) {
  const router = useRouter();
  const [values, setValues] = useState({
    name: user.name,
    phone: user.phone ?? '',
    street: user.address?.street ?? '',
    city: user.address?.city ?? '',
    state: user.address?.state ?? '',
    postalCode: user.address?.postalCode ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof values) => (e: { target: { value: string } }) => setValues({ ...values, [key]: e.target.value });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    const parsed = accountSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const { name, phone, street, city, state, postalCode } = parsed.data;
      await authService.updateAccount({ name, phone, address: { street, city, state, postalCode } });
      setMessage({ tone: 'success', text: 'Your account details were saved.' });
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.fieldErrors.length > 0) setErrors(err.fieldMap);
      setMessage({ tone: 'error', text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      <Input id="email" label="Email" value={user.email} disabled readOnly hint="Email cannot be changed." />
      <Input id="name" label="Full name" value={values.name} onChange={set('name')} error={errors.name} />
      <Input id="phone" label="Contact number" type="tel" value={values.phone} onChange={set('phone')} error={errors.phone} />
      <Input id="street" label="Street address" value={values.street} onChange={set('street')} error={errors['address.street']} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Input id="city" label="City" value={values.city} onChange={set('city')} />
        <Input id="state" label="State" value={values.state} onChange={set('state')} />
        <Input id="postalCode" label="Postal code" value={values.postalCode} onChange={set('postalCode')} />
      </div>
      <Button type="submit" loading={saving}>
        Save changes
      </Button>
    </form>
  );
}
