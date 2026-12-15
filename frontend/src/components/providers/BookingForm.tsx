'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { DaySlots, PublicService, Role } from '@/types';
import { ApiClientError } from '@/lib/http';
import { errorMessage } from '@/lib/api-client';
import { formatRate, formatSlot, todayLocalKey } from '@/lib/format';
import { discoveryService, requestService } from '@/lib/services';
import { bookingSchema, fieldErrors } from '@/lib/validation';
import { Button, buttonClass } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { Alert, Spinner } from '@/components/ui/Feedback';
import { Card } from '@/components/ui/Card';

interface BookingFormProps {
  providerId: string;
  providerName: string;
  services: PublicService[];
  viewerRole: Role | null;
  defaultAddress: string;
}

const REASON_TEXT = { BLOCKED: 'Unavailable', BOOKED: 'Booked', PAST: 'Passed' } as const;

export function BookingForm({ providerId, providerName, services, viewerRole, defaultAddress }: BookingFormProps) {
  const router = useRouter();
  const [values, setValues] = useState({
    serviceListingId: services[0]?.id ?? '',
    requestedDate: '',
    requestedTimeSlot: '',
    serviceAddress: defaultAddress,
    problemDescription: '',
  });
  const [day, setDay] = useState<DaySlots | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadSlots = useCallback(
    async (date: string) => {
      if (!date) {
        setDay(null);
        return;
      }
      setLoadingSlots(true);
      setSlotError(null);
      try {
        setDay(await discoveryService.daySlots(providerId, date));
      } catch (err) {
        setDay(null);
        setSlotError(errorMessage(err));
      } finally {
        setLoadingSlots(false);
      }
    },
    [providerId],
  );

  useEffect(() => {
    void loadSlots(values.requestedDate);
  }, [values.requestedDate, loadSlots]);

  /* ---------- gated states ---------- */
  if (services.length === 0) {
    return (
      <Card>
        <h2 className="text-lg font-semibold">Book this provider</h2>
        <p className="mt-2 text-sm text-slate-600">This provider has no active services to book right now.</p>
      </Card>
    );
  }
  if (viewerRole === null) {
    return (
      <Card>
        <h2 className="text-lg font-semibold">Book {providerName}</h2>
        <p className="mt-2 text-sm text-slate-600">Log in or create a customer account to request an appointment.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/login?next=${encodeURIComponent(`/providers/${providerId}`)}`} className={buttonClass('primary')}>
            Log in
          </Link>
          <Link href="/register" className={buttonClass('secondary')}>
            Sign up
          </Link>
        </div>
      </Card>
    );
  }
  if (viewerRole !== 'CUSTOMER') {
    return (
      <Card>
        <h2 className="text-lg font-semibold">Booking</h2>
        <p className="mt-2 text-sm text-slate-600">Only customer accounts can book services.</p>
      </Card>
    );
  }

  const selectedService = services.find((s) => s.id === values.serviceListingId);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerError(null);
    const parsed = bookingSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const created = await requestService.create({ providerId, ...parsed.data });
      router.push(`/dashboard/requests/${created.id}`);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.fieldErrors.length > 0) setErrors(err.fieldMap);
        // The slot may have been taken or blocked meanwhile: refresh what the customer sees.
        if (err.code === 'SLOT_UNAVAILABLE' || err.code === 'INVALID_SLOT') {
          setValues((v) => ({ ...v, requestedTimeSlot: '' }));
          void loadSlots(values.requestedDate);
        }
      }
      setServerError(errorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <h2 className="text-lg font-semibold">Request an appointment</h2>
      <form onSubmit={onSubmit} noValidate className="mt-4 space-y-4">
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <Select
          id="serviceListingId"
          label="Service"
          value={values.serviceListingId}
          onChange={(e) => setValues({ ...values, serviceListingId: e.target.value })}
          error={errors.serviceListingId}
          hint={selectedService ? formatRate(selectedService.rateUnit, selectedService.baseRate) : undefined}
        >
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title} ({s.category.name})
            </option>
          ))}
        </Select>

        <Input
          id="requestedDate"
          label="Preferred date"
          type="date"
          min={todayLocalKey()}
          max={todayLocalKey(90)}
          value={values.requestedDate}
          onChange={(e) => setValues({ ...values, requestedDate: e.target.value, requestedTimeSlot: '' })}
          error={errors.requestedDate}
        />

        {values.requestedDate && (
          <fieldset>
            <legend className="mb-1 block text-sm font-medium text-slate-700">Time slot</legend>
            {loadingSlots && <Spinner label="Checking availability…" />}
            {slotError && <Alert tone="error">{slotError}</Alert>}
            {!loadingSlots && day && !day.isWorkingDay && (
              <Alert tone="warning">{providerName} does not work on this day. Please choose another date.</Alert>
            )}
            {!loadingSlots && day && day.isWorkingDay && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {day.slots.map((s) => {
                  const selected = values.requestedTimeSlot === s.slot;
                  return (
                    <button
                      key={s.slot}
                      type="button"
                      disabled={!s.available}
                      aria-pressed={selected}
                      title={s.available ? 'Available' : `${REASON_TEXT[s.reason ?? 'BLOCKED']} — cannot be selected`}
                      onClick={() => setValues({ ...values, requestedTimeSlot: s.slot })}
                      className={`rounded-lg border px-2 py-2 text-sm transition ${
                        selected
                          ? 'border-brand-600 bg-brand-600 text-white'
                          : s.available
                            ? 'border-slate-300 bg-white hover:border-brand-600'
                            : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through'
                      }`}
                    >
                      {formatSlot(s.slot)}
                      {!s.available && <span className="block text-[11px] no-underline">{REASON_TEXT[s.reason ?? 'BLOCKED']}</span>}
                    </button>
                  );
                })}
              </div>
            )}
            {errors.requestedTimeSlot && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                {errors.requestedTimeSlot}
              </p>
            )}
          </fieldset>
        )}

        <Textarea
          id="serviceAddress"
          label="Service address"
          rows={2}
          value={values.serviceAddress}
          onChange={(e) => setValues({ ...values, serviceAddress: e.target.value })}
          error={errors.serviceAddress}
        />
        <Textarea
          id="problemDescription"
          label="Describe the problem"
          rows={4}
          maxLength={1000}
          value={values.problemDescription}
          onChange={(e) => setValues({ ...values, problemDescription: e.target.value })}
          error={errors.problemDescription}
          hint="What needs fixing? Mention anything the provider should bring."
        />

        <Button type="submit" loading={submitting} className="w-full">
          Send request
        </Button>
        <p className="text-xs text-slate-500">No payment is taken. The provider will accept or decline your request.</p>
      </form>
    </Card>
  );
}
