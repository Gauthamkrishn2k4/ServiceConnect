import { z } from 'zod';

/**
 * Client-side validation mirrors the backend rules for instant feedback.
 * The backend remains the source of truth and re-validates everything.
 */
const email = z.string().trim().toLowerCase().min(1, 'Email is required').email('Enter a valid email address');
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/\d/, 'Password must contain at least one number');
const phone = z.string().trim().regex(/^\+?[\d\s()-]{7,20}$/, 'Enter a valid phone number');

export const loginSchema = z.object({ email, password: z.string().min(1, 'Password is required') });

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email,
  password,
  role: z.enum(['CUSTOMER', 'PROVIDER']),
  phone: z.union([phone, z.literal('')]),
});

export const accountSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  phone: z.union([phone, z.literal('')]),
  street: z.string().trim().max(200),
  city: z.string().trim().max(100),
  state: z.string().trim().max(100),
  postalCode: z.string().trim().max(20),
});

export const bookingSchema = z.object({
  serviceListingId: z.string().min(1, 'Choose a service'),
  requestedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date'),
  requestedTimeSlot: z.string().min(1, 'Choose an available time slot'),
  serviceAddress: z.string().trim().min(5, 'Please enter the full service address').max(300),
  problemDescription: z.string().trim().min(10, 'Please describe the problem in at least 10 characters').max(1000),
});

export const providerProfileSchema = z.object({
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters').max(80),
  bio: z.string().trim().max(500, 'Bio must be at most 500 characters'),
  experienceYears: z.number({ invalid_type_error: 'Enter the years of experience' }).int('Whole years only').min(0).max(60),
  serviceAreas: z.array(z.string().trim().min(2)).min(1, 'Add at least one service area').max(20),
  profileImageUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), 'Enter a valid http(s) URL'),
});

export const listingSchema = z
  .object({
    categoryId: z.string().min(1, 'Choose a category'),
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
    description: z.string().trim().min(10, 'Description must be at least 10 characters').max(1000),
    rateUnit: z.enum(['FIXED', 'PER_HOUR', 'INSPECTION_REQUIRED']),
    baseRate: z.number({ invalid_type_error: 'Enter a rate' }).min(0).max(1_000_000),
  })
  .superRefine((v, ctx) => {
    if (v.rateUnit !== 'INSPECTION_REQUIRED' && v.baseRate <= 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['baseRate'], message: 'Base rate must be greater than 0' });
    }
  });

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  description: z.string().trim().max(300),
});

/** Flatten a ZodError into { field: firstMessage }. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
