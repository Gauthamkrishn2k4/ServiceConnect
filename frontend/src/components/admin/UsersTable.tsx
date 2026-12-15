'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { AdminUserRow } from '@/types';
import { errorMessage } from '@/lib/api-client';
import { formatDateTime } from '@/lib/format';
import { adminService } from '@/lib/services';
import { AccountBadge, ApprovalBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Alert, EmptyState } from '@/components/ui/Feedback';

const ROLE_LABEL = { CUSTOMER: 'Customer', PROVIDER: 'Provider', ADMIN: 'Admin' } as const;

export function UsersTable({ users }: { users: AdminUserRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  async function run(key: string, action: () => Promise<unknown>, success: string) {
    setBusy(key);
    setMessage(null);
    try {
      await action();
      setMessage({ tone: 'success', text: success });
      router.refresh();
    } catch (err) {
      setMessage({ tone: 'error', text: errorMessage(err) });
    } finally {
      setBusy(null);
    }
  }

  if (users.length === 0) return <EmptyState title="No users match these filters" />;

  return (
    <div className="space-y-3">
      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="px-4 py-3">User</th>
              <th scope="col" className="px-4 py-3">Role</th>
              <th scope="col" className="px-4 py-3">Account</th>
              <th scope="col" className="px-4 py-3">Provider review</th>
              <th scope="col" className="px-4 py-3">Joined</th>
              <th scope="col" className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{u.name}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </td>
                <td className="px-4 py-3">{ROLE_LABEL[u.role]}</td>
                <td className="px-4 py-3">
                  <AccountBadge status={u.accountStatus} />
                </td>
                <td className="px-4 py-3">{u.providerApprovalStatus ? <ApprovalBadge status={u.providerApprovalStatus} /> : <span className="text-slate-400">—</span>}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDateTime(u.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap justify-end gap-2">
                    {u.role === 'PROVIDER' && u.providerApprovalStatus !== 'APPROVED' && (
                      <Button loading={busy === `a-${u.id}`} disabled={busy !== null} onClick={() => run(`a-${u.id}`, () => adminService.setProviderApproval(u.id, 'APPROVED'), `${u.name} approved.`)}>
                        Approve
                      </Button>
                    )}
                    {u.role === 'PROVIDER' && u.providerApprovalStatus === 'APPROVED' && (
                      <Button variant="secondary" loading={busy === `s-${u.id}`} disabled={busy !== null} onClick={() => run(`s-${u.id}`, () => adminService.setProviderApproval(u.id, 'SUSPENDED'), `${u.name} removed from public listings.`)}>
                        Suspend provider
                      </Button>
                    )}
                    {u.role !== 'ADMIN' &&
                      (u.accountStatus === 'ACTIVE' ? (
                        <Button variant="danger" loading={busy === `u-${u.id}`} disabled={busy !== null} onClick={() => window.confirm(`Suspend ${u.name}'s account? They will be logged out and unable to sign in.`) && void run(`u-${u.id}`, () => adminService.setUserStatus(u.id, 'SUSPENDED'), `${u.name}'s account suspended.`)}>
                          Suspend account
                        </Button>
                      ) : (
                        <Button loading={busy === `u-${u.id}`} disabled={busy !== null} onClick={() => run(`u-${u.id}`, () => adminService.setUserStatus(u.id, 'ACTIVE'), `${u.name}'s account reactivated.`)}>
                          Reactivate
                        </Button>
                      ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
