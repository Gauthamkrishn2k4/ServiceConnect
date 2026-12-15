import { cache } from 'react';
import { redirect } from 'next/navigation';
import type { Role, SessionData } from '@/types';
import { ApiClientError } from './http';
import { serverRequest } from './server-api';

export const ROLE_HOME: Record<Role, string> = {
  CUSTOMER: '/dashboard/customer',
  PROVIDER: '/dashboard/provider',
  ADMIN: '/dashboard/admin',
};

/** Current session or null. Memoised per request so layouts and pages share one /auth/me call. */
export const getSession = cache(async (): Promise<SessionData | null> => {
  try {
    const { data } = await serverRequest<SessionData>('/auth/me');
    return data;
  } catch (error) {
    if (error instanceof ApiClientError && (error.status === 401 || error.status === 403)) return null;
    throw error;
  }
});

export async function requireSession(): Promise<SessionData> {
  const session = await getSession();
  if (!session) redirect('/login?expired=1');
  return session;
}

/** UX guard only — the API enforces the same rule on every request. */
export async function requireRole(role: Role): Promise<SessionData> {
  const session = await requireSession();
  if (session.user.role !== role) redirect(ROLE_HOME[session.user.role]);
  return session;
}
