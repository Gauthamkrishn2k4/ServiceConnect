import { cookies } from 'next/headers';
import type { ApiSuccess, Paginated } from '@/types';
import { ApiClientError, buildQuery, handleResponse, type Query } from './http';

/** Server-only variable (no NEXT_PUBLIC_ prefix): the real address of the Express API. */
const BACKEND_URL = (process.env.BACKEND_URL ?? 'http://localhost:5000').replace(/\/$/, '');

/**
 * Request helper for Server Components. It forwards the visitor's cookies so the API sees the same
 * authenticated user, and never caches (data is per-user and changes often).
 */
export async function serverRequest<T>(path: string, query?: Query): Promise<ApiSuccess<T>> {
  const cookieHeader = (await cookies()).toString();
  let res: Response;
  try {
    res = await fetch(`${BACKEND_URL}/api${path}${buildQuery(query)}`, {
      headers: { accept: 'application/json', ...(cookieHeader ? { cookie: cookieHeader } : {}) },
      cache: 'no-store',
    });
  } catch {
    throw new ApiClientError('The service is temporarily unreachable. Please try again shortly.', 0, 'NETWORK_ERROR');
  }
  return handleResponse<T>(res);
}

export async function serverList<T>(path: string, query?: Query): Promise<Paginated<T>> {
  const res = await serverRequest<T[]>(path, query);
  return {
    items: res.data,
    meta: res.meta ?? { page: 1, limit: res.data.length, total: res.data.length, totalPages: 1 },
  };
}
