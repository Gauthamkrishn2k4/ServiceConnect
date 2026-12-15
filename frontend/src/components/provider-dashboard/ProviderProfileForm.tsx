'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { ProviderProfile } from '@/types';
import { ApiClientError } from '@/lib/http';
import { errorMessage } from '@/lib/api-client';
import { providerService } from '@/lib/services';
import { fieldErrors, providerProfileSchema } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Field';
import { Alert } from '@/components/ui/Feedback';

export function ProviderProfileForm({ profile }: { profile: ProviderProfile }) {
  const router = useRouter();
  const [values, setValues] = useState({
    displayName: profile.displayName,
    bio: profile.bio,
    experienceYears: String(profile.experienceYears),
    serviceAreas: profile.serviceAreas.join(', '),
    profileImageUrl: profile.profileImageUrl ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    const candidate = {
      displayName: values.displayName,
      bio: values.bio,
      experienceYears: values.experienceYears.trim() === '' ? Number.NaN : Number(values.experienceYears),
      serviceAreas: values.serviceAreas.split(',').map((a) => a.trim()).filter(Boolean),
      profileImageUrl: values.profileImageUrl,
    };
    const parsed = providerProfileSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await providerService.saveProfile(parsed.data);
      setMessage({ tone: 'success', text: 'Business profile saved.' });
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
      <Input id="displayName" label="Display name" value={values.displayName} onChange={(e) => setValues({ ...values, displayName: e.target.value })} error={errors.displayName} hint="Shown to customers in search results." />
      <Textarea id="bio" label="Short bio" rows={4} maxLength={500} value={values.bio} onChange={(e) => setValues({ ...values, bio: e.target.value })} error={errors.bio} hint={`${values.bio.length}/500`} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input id="experienceYears" label="Years of experience" type="number" min={0} max={60} value={values.experienceYears} onChange={(e) => setValues({ ...values, experienceYears: e.target.value })} error={errors.experienceYears} />
        <Input id="profileImageUrl" label="Profile image URL (optional)" type="url" placeholder="https://…" value={values.profileImageUrl} onChange={(e) => setValues({ ...values, profileImageUrl: e.target.value })} error={errors.profileImageUrl} />
      </div>
      <Input
        id="serviceAreas"
        label="Service areas"
        value={values.serviceAreas}
        onChange={(e) => setValues({ ...values, serviceAreas: e.target.value })}
        error={errors.serviceAreas}
        hint="Comma separated, e.g. Kochi, Edappally, Kakkanad"
      />
      <Button type="submit" loading={saving}>
        Save profile
      </Button>
    </form>
  );
}
