import type { ApiSuccess, Paginated } from '@/types';
import { ApiClientError, buildQuery, handleResponse, type Query } from './http';

/** Empty by default => same-origin "/api/..." which Next proxies to the Express API. */
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Query;
}

/** Browser-side request helper. Every call to the backend from client components goes through here. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiSuccess<T>> {
  const hasBody = options.body !== undefined;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api${path}${buildQuery(options.query)}`, {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers: hasBody ? { 'Content-Type': 'application/json' } : undefined,
      body: hasBody ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiClientError('Unable to reach the server. Check your connection and try again.', 0, 'NETWORK_ERROR');
  }
  return handleResponse<T>(res);
}

export async function apiList<T>(path: string, query?: Query): Promise<Paginated<T>> {
  const res = await apiRequest<T[]>(path, { query });
  return {
    items: res.data,
    meta: res.meta ?? { page: 1, limit: res.data.length, total: res.data.length, totalPages: 1 },
  };
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}
