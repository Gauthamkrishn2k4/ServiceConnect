'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { RequestStatus, Role } from '@/types';
import { errorMessage } from '@/lib/api-client';
import { requestService } from '@/lib/services';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Feedback';

interface RequestActionsProps {
  requestId: string;
  status: RequestStatus;
  viewer: Role;
}

type ProviderTarget = 'ACCEPTED' | 'REJECTED' | 'IN_PROGRESS' | 'COMPLETED';

export function RequestActions({ requestId, status, viewer }: RequestActionsProps) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState('');

  async function run(key: string, action: () => Promise<unknown>) {
    setBusy(key);
    setError(null);
    try {
      await action();
      setNote('');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      router.refresh(); // state may have changed under us (e.g. concurrent update)
    } finally {
      setBusy(null);
    }
  }

  const providerAction = (target: ProviderTarget) => () => requestService.updateStatus(requestId, target, note.trim() || undefined);

  const canProviderAct = viewer === 'PROVIDER' && (status === 'PENDING' || status === 'ACCEPTED' || status === 'IN_PROGRESS');
  const canCustomerCancel = viewer === 'CUSTOMER' && (status === 'PENDING' || status === 'ACCEPTED');
  if (!canProviderAct && !canCustomerCancel) return null;

  return (
    <div className="space-y-3">
      {error && <Alert tone="error">{error}</Alert>}

      {(status === 'PENDING' && viewer === 'PROVIDER') || canCustomerCancel ? (
        <div>
          <label htmlFor="action-note" className="mb-1 block text-sm font-medium text-slate-700">
            Note <span className="font-normal text-slate-500">(optional, visible in the history)</span>
          </label>
          <input
            id="action-note"
            value={note}
            maxLength={300}
            onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder={viewer === 'CUSTOMER' ? 'Reason for cancelling' : 'Message to the customer'}
          />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {viewer === 'PROVIDER' && status === 'PENDING' && (
          <>
            <Button loading={busy === 'accept'} disabled={busy !== null} onClick={() => run('accept', providerAction('ACCEPTED'))}>
              Accept request
            </Button>
            <Button variant="danger" loading={busy === 'reject'} disabled={busy !== null} onClick={() => run('reject', providerAction('REJECTED'))}>
              Reject
            </Button>
          </>
        )}
        {viewer === 'PROVIDER' && status === 'ACCEPTED' && (
          <Button loading={busy === 'start'} disabled={busy !== null} onClick={() => run('start', providerAction('IN_PROGRESS'))}>
            Start job
          </Button>
        )}
        {viewer === 'PROVIDER' && status === 'IN_PROGRESS' && (
          <Button loading={busy === 'complete'} disabled={busy !== null} onClick={() => run('complete', providerAction('COMPLETED'))}>
            Mark as completed
          </Button>
        )}
        {canCustomerCancel && (
          <Button
            variant="danger"
            loading={busy === 'cancel'}
            disabled={busy !== null}
            onClick={() => {
              if (window.confirm('Cancel this service request?')) {
                void run('cancel', () => requestService.cancel(requestId, note.trim() || undefined));
              }
            }}
          >
            Cancel request
          </Button>
        )}
      </div>
    </div>
  );
}
