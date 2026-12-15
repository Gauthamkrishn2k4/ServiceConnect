'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { RateUnit, ServiceCategory, ServiceListing } from '@/types';
import { RATE_UNITS } from '@/types';
import { ApiClientError } from '@/lib/http';
import { errorMessage } from '@/lib/api-client';
import { formatRate } from '@/lib/format';
import { providerService, type ListingPayload } from '@/lib/services';
import { fieldErrors, listingSchema } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { ActiveBadge } from '@/components/ui/Badge';
import { Alert, EmptyState } from '@/components/ui/Feedback';
import { Card } from '@/components/ui/Card';

const RATE_LABEL: Record<RateUnit, string> = {
  FIXED: 'Fixed price',
  PER_HOUR: 'Per hour',
  INSPECTION_REQUIRED: 'Inspection required',
};

interface FormValues {
  categoryId: string;
  title: string;
  description: string;
  rateUnit: RateUnit;
  baseRate: string;
}

const emptyForm = (categoryId: string): FormValues => ({ categoryId, title: '', description: '', rateUnit: 'FIXED', baseRate: '' });

export function ServicesManager({ listings, categories }: { listings: ServiceListing[]; categories: ServiceCategory[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [values, setValues] = useState<FormValues>(emptyForm(categories[0]?.id ?? ''));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  function openCreate() {
    setEditingId(null);
    setValues(emptyForm(categories[0]?.id ?? ''));
    setErrors({});
    setMessage(null);
    setFormOpen(true);
  }

  function openEdit(l: ServiceListing) {
    setEditingId(l.id);
    setValues({ categoryId: l.categoryId, title: l.title, description: l.description, rateUnit: l.rateUnit, baseRate: String(l.baseRate) });
    setErrors({});
    setMessage(null);
    setFormOpen(true);
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    const candidate = {
      ...values,
      baseRate: values.rateUnit === 'INSPECTION_REQUIRED' && values.baseRate.trim() === '' ? 0 : values.baseRate.trim() === '' ? Number.NaN : Number(values.baseRate),
    };
    const parsed = listingSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const existing = listings.find((l) => l.id === editingId);
      const payload: ListingPayload = { ...parsed.data, isActive: existing?.isActive ?? true };
      if (editingId) await providerService.updateListing(editingId, payload);
      else await providerService.createListing(payload);
      setFormOpen(false);
      setMessage({ tone: 'success', text: editingId ? 'Service updated.' : 'Service added.' });
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.fieldErrors.length > 0) setErrors(err.fieldMap);
      setMessage({ tone: 'error', text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(l: ServiceListing) {
    setBusyId(l.id);
    setMessage(null);
    try {
      if (l.isActive) {
        await providerService.deactivateListing(l.id);
      } else {
        await providerService.updateListing(l.id, {
          categoryId: l.categoryId,
          title: l.title,
          description: l.description,
          baseRate: l.baseRate,
          rateUnit: l.rateUnit,
          isActive: true,
        });
      }
      setMessage({ tone: 'success', text: l.isActive ? 'Service deactivated. It is no longer visible to customers.' : 'Service reactivated.' });
      router.refresh();
    } catch (err) {
      setMessage({ tone: 'error', text: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {message && <Alert tone={message.tone}>{message.text}</Alert>}

      {!formOpen && (
        <div>
          <Button onClick={openCreate} disabled={categories.length === 0}>
            + Add a service
          </Button>
          {categories.length === 0 && <p className="mt-2 text-sm text-slate-500">No active categories are available yet. Ask an administrator to create one.</p>}
        </div>
      )}

      {formOpen && (
        <Card>
          <h2 className="mb-4 text-lg font-semibold">{editingId ? 'Edit service' : 'Add a service'}</h2>
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <Select id="categoryId" label="Category" value={values.categoryId} onChange={(e) => setValues({ ...values, categoryId: e.target.value })} error={errors.categoryId}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Input id="title" label="Service title" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} error={errors.title} />
            <Textarea id="description" label="Description" rows={3} maxLength={1000} value={values.description} onChange={(e) => setValues({ ...values, description: e.target.value })} error={errors.description} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Select id="rateUnit" label="Rate type" value={values.rateUnit} onChange={(e) => setValues({ ...values, rateUnit: e.target.value as RateUnit })} error={errors.rateUnit}>
                {RATE_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {RATE_LABEL[u]}
                  </option>
                ))}
              </Select>
              <Input
                id="baseRate"
                label={values.rateUnit === 'INSPECTION_REQUIRED' ? 'Inspection fee (optional)' : 'Base rate'}
                type="number"
                min={0}
                step="1"
                value={values.baseRate}
                onChange={(e) => setValues({ ...values, baseRate: e.target.value })}
                error={errors.baseRate}
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" loading={saving}>
                {editingId ? 'Save changes' : 'Add service'}
              </Button>
              <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {listings.length === 0 ? (
        <EmptyState title="No services yet" description="Add the services you offer so customers can find and book you." />
      ) : (
        <ul className="space-y-3">
          {listings.map((l) => (
            <li key={l.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{l.title}</h3>
                    <ActiveBadge active={l.isActive} />
                  </div>
                  <p className="text-xs text-slate-500">
                    {categoryName.get(l.categoryId) ?? 'Category unavailable'} · {formatRate(l.rateUnit, l.baseRate)}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">{l.description}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => openEdit(l)} disabled={busyId !== null}>
                    Edit
                  </Button>
                  <Button variant={l.isActive ? 'danger' : 'primary'} loading={busyId === l.id} disabled={busyId !== null} onClick={() => toggleActive(l)}>
                    {l.isActive ? 'Deactivate' : 'Reactivate'}
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
