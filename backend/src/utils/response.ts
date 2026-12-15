import type { Response } from 'express';
import type { ApiSuccess, PageMeta } from '../types';

interface SendOptions {
  status?: number;
  message?: string;
  meta?: PageMeta;
}

/** Every successful response uses the same envelope: { success, message?, data, meta? } */
export function sendSuccess<T>(res: Response, data: T, options: SendOptions = {}): Response {
  const body: ApiSuccess<T> = { success: true, data };
  if (options.message) body.message = options.message;
  if (options.meta) body.meta = options.meta;
  return res.status(options.status ?? 200).json(body);
}

export function pageMeta(page: number, limit: number, total: number): PageMeta {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}
