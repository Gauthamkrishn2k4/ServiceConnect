'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { authService } from '@/lib/services';

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    setBusy(true);
    try {
      await authService.logout();
    } finally {
      // Even if the request failed, leave the protected area; the cookie simply expires on its own.
      router.push('/');
      router.refresh();
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={busy}
      className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
    >
      {busy ? 'Logging out…' : 'Log out'}
    </button>
  );
}
