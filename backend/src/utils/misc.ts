import { randomInt } from 'node:crypto';

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const REF_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L

/** e.g. SC-20261215-K7M2QX — unique index on the model is the final guarantee. */
export function generateRequestReference(now: Date = new Date()): string {
  const date = now.toISOString().slice(0, 10).replace(/-/g, '');
  let suffix = '';
  for (let i = 0; i < 6; i += 1) suffix += REF_ALPHABET[randomInt(REF_ALPHABET.length)];
  return `SC-${date}-${suffix}`;
}

interface MongoDuplicateError {
  code?: number;
  keyPattern?: Record<string, unknown>;
}

/** True for E11000 errors, optionally restricted to an index containing `field`. */
export function isDuplicateKeyError(err: unknown, field?: string): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const e = err as MongoDuplicateError;
  if (e.code !== 11000) return false;
  return field ? Boolean(e.keyPattern && field in e.keyPattern) : true;
}
