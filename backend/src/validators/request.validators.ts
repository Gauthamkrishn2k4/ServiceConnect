import { z } from 'zod';
import { REQUEST_STATUSES } from '../types';
import { emptyToUndefined, paginationShape, zDateKey, zObjectId, zSlot } from './common';

export const createRequestSchema = z
  .object({
    providerId: zObjectId,
    serviceListingId: zObjectId,
    requestedDate: zDateKey,
    requestedTimeSlot: zSlot,
    serviceAddress: z.string().trim().min(5, 'Please enter the full service address').max(300),
    problemDescription: z
      .string()
      .trim()
      .min(10, 'Please describe the problem in at least 10 characters')
      .max(1000),
  })
  .strict();
export type CreateRequestInput = z.infer<typeof createRequestSchema>;

export const providerStatusSchema = z
  .object({
    status: z.enum(['ACCEPTED', 'REJECTED', 'IN_PROGRESS', 'COMPLETED']),
    note: z.string().trim().max(300).optional(),
  })
  .strict();
export type ProviderStatusInput = z.infer<typeof providerStatusSchema>;

export const cancelRequestSchema = z
  .object({ reason: z.string().trim().max(300).optional() })
  .strict();
export type CancelRequestInput = z.infer<typeof cancelRequestSchema>;

export const requestListQuerySchema = z.object({
  ...paginationShape,
  status: emptyToUndefined(z.enum(REQUEST_STATUSES)).optional(),
});
export type RequestListQuery = z.infer<typeof requestListQuerySchema>;

export const adminRequestListQuerySchema = requestListQuerySchema.extend({
  q: emptyToUndefined(z.string().trim().max(40)).optional(),
});
export type AdminRequestListQuery = z.infer<typeof adminRequestListQuerySchema>;
