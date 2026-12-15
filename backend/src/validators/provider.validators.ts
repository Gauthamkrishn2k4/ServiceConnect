import { z } from 'zod';
import { RATE_UNITS } from '../types';
import { hasOverlappingSlots } from '../utils/time';
import { emptyToUndefined, paginationShape, zDateKey, zHttpUrl, zObjectId, zSlot } from './common';

/* ---------------------------- profile ---------------------------- */
export const providerProfileSchema = z
  .object({
    displayName: z.string().trim().min(2, 'Display name must be at least 2 characters').max(80),
    bio: z.string().trim().max(500).default(''),
    experienceYears: z.number().int().min(0).max(60).default(0),
    serviceAreas: z
      .array(z.string().trim().min(2, 'Service area is too short').max(60))
      .min(1, 'Add at least one service area')
      .max(20)
      .transform((areas) => [...new Set(areas.map((a) => a.toLowerCase()))]),
    profileImageUrl: z.union([zHttpUrl, z.literal('')]).optional(),
  })
  .strict();
export type ProviderProfileInput = z.infer<typeof providerProfileSchema>;

/* ---------------------------- listings --------------------------- */
export const listingSchema = z
  .object({
    categoryId: zObjectId,
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
    description: z.string().trim().min(10, 'Description must be at least 10 characters').max(1000),
    baseRate: z.number().min(0).max(1_000_000).default(0),
    rateUnit: z.enum(RATE_UNITS),
    isActive: z.boolean().default(true),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.rateUnit !== 'INSPECTION_REQUIRED' && v.baseRate <= 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['baseRate'], message: 'Base rate must be greater than 0' });
    }
  });
export type ListingInput = z.infer<typeof listingSchema>;

export const listingListQuerySchema = z.object({
  ...paginationShape,
  limit: z.coerce.number().int().min(1).max(50).default(20),
  isActive: emptyToUndefined(z.enum(['true', 'false']).transform((v) => v === 'true')).optional(),
});
export type ListingListQuery = z.infer<typeof listingListQuerySchema>;

/* -------------------------- availability ------------------------- */
export const availabilitySchema = z
  .object({
    weekly: z
      .array(
        z
          .object({
            dayOfWeek: z.number().int().min(0).max(6),
            slots: z.array(zSlot).max(12),
          })
          .strict(),
      )
      .max(7),
    blockedDates: z
      .array(
        z
          .object({
            date: zDateKey,
            // empty array = the whole day is blocked
            slots: z.array(zSlot).max(12).default([]),
          })
          .strict(),
      )
      .max(366)
      .default([]),
  })
  .strict()
  .superRefine((v, ctx) => {
    const days = new Set<number>();
    v.weekly.forEach((d, i) => {
      if (days.has(d.dayOfWeek)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['weekly', i, 'dayOfWeek'], message: 'Duplicate day of week' });
      }
      days.add(d.dayOfWeek);
      if (hasOverlappingSlots(d.slots)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['weekly', i, 'slots'], message: 'Time slots must not overlap or repeat' });
      }
    });
    const dates = new Set<string>();
    v.blockedDates.forEach((b, i) => {
      if (dates.has(b.date)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['blockedDates', i, 'date'], message: 'Duplicate blocked date' });
      }
      dates.add(b.date);
    });
  });
export type AvailabilityInput = z.infer<typeof availabilitySchema>;

/* --------------------------- discovery --------------------------- */
export const providerListQuerySchema = z.object({
  ...paginationShape,
  limit: z.coerce.number().int().min(1).max(50).default(12),
  q: emptyToUndefined(z.string().trim().max(80)).optional(),
  category: emptyToUndefined(zObjectId).optional(),
  area: emptyToUndefined(z.string().trim().max(60)).optional(),
  date: emptyToUndefined(zDateKey).optional(),
  sort: z.enum(['name_asc', 'name_desc']).default('name_asc'),
});
export type ProviderListQuery = z.infer<typeof providerListQuerySchema>;

export const daySlotsQuerySchema = z.object({ date: zDateKey });
