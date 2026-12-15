'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { ServiceCategory } from '@/types';
import { ApiClientError } from '@/lib/http';
import { errorMessage } from '@/lib/api-client';
import { adminService } from '@/lib/services';
import { categorySchema, fieldErrors } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Field';
import { ActiveBadge } from '@/components/ui/Badge';
import { Alert, EmptyState } from '@/components/ui/Feedback';
import { Card } from '@/components/ui/Card';

export function CategoriesManager({ categories }: { categories: ServiceCategory[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [values, setValues] = useState({ name: '', description: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  function startEdit(c: ServiceCategory) {
    setEditingId(c.id);
    setValues({ name: c.name, description: c.description });
    setErrors({});
    setMessage(null);
  }

  function reset() {
    setEditingId(null);
    setValues({ name: '', description: '' });
    setErrors({});
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    const parsed = categorySchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      if (editingId) await adminService.updateCategory(editingId, parsed.data);
      else await adminService.createCategory(parsed.data);
      setMessage({ tone: 'success', text: editingId ? 'Category updated.' : 'Category created.' });
      reset();
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.fieldErrors.length > 0) setErrors(err.fieldMap);
      setMessage({ tone: 'error', text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  async function toggle(c: ServiceCategory) {
    setBusyId(c.id);
    setMessage(null);
    try {
      await adminService.setCategoryStatus(c.id, !c.isActive);
      setMessage({ tone: 'success', text: c.isActive ? `${c.name} deactivated. It no longer appears publicly.` : `${c.name} activated.` });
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

      <Card>
        <h2 className="mb-4 text-lg font-semibold">{editingId ? 'Edit category' : 'Add a category'}</h2>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <Input id="cat-name" label="Name" value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} error={errors.name} />
          <Textarea id="cat-description" label="Description" rows={2} maxLength={300} value={values.description} onChange={(e) => setValues({ ...values, description: e.target.value })} error={errors.description} />
          <div className="flex gap-2">
            <Button type="submit" loading={saving}>
              {editingId ? 'Save changes' : 'Create category'}
            </Button>
            {editingId && (
              <Button variant="secondary" onClick={reset} disabled={saving}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      </Card>

      {categories.length === 0 ? (
        <EmptyState title="No categories yet" description="Create the first category above." />
      ) : (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {categories.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-slate-900">{c.name}</p>
                  <ActiveBadge active={c.isActive} />
                </div>
                {c.description && <p className="text-sm text-slate-500">{c.description}</p>}
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => startEdit(c)} disabled={busyId !== null}>
                  Edit
                </Button>
                <Button variant={c.isActive ? 'danger' : 'primary'} loading={busyId === c.id} disabled={busyId !== null} onClick={() => toggle(c)}>
                  {c.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
