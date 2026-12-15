import { z } from 'zod';
import { isValidDateKey, isValidSlot } from '../utils/time';

export const zObjectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const zDateKey = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
  .refine(isValidDateKey, 'Invalid calendar date');

export const zSlot = z
  .string()
  .refine(isValidSlot, 'Time slot must look like 09:00-11:00 and end after it starts');

export const zPhone = z
  .string()
  .trim()
  .regex(/^\+?[\d\s()-]{7,20}$/, 'Enter a valid phone number');

/** HTTP(S) only: `new URL()` happily accepts javascript: URLs, so check the protocol explicitly. */
export const zHttpUrl = z
  .string()
  .trim()
  .max(500)
  .url('Enter a valid URL')
  .refine((v) => /^https?:\/\//i.test(v), 'URL must start with http:// or https://');

/** Treats "" (an untouched HTML form field) as "not provided". */
export const emptyToUndefined = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), schema);

export const idParamSchema = z.object({ id: zObjectId });

export const paginationShape = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
};
export const paginationQuerySchema = z.object(paginationShape);
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
