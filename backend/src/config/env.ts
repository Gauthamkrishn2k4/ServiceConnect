import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  CLIENT_ORIGINS: z.string().default('http://localhost:3000'),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  COOKIE_DOMAIN: z.string().optional(),
  TRUST_PROXY: z.coerce.number().int().min(0).default(1),
  BUSINESS_TIMEZONE: z.string().default('Asia/Kolkata'),
  CANCELLATION_CUTOFF_HOURS: z.coerce.number().min(0).max(168).default(2),
  MAX_BOOKING_ADVANCE_DAYS: z.coerce.number().int().min(1).max(365).default(90),
  ADMIN_NAME: z.string().optional(),
  ADMIN_EMAIL: z.string().email().optional().or(z.literal('')),
  ADMIN_PASSWORD: z.string().min(8).optional().or(z.literal('')),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

const raw = parsed.data;

// Fail fast on a bad timezone instead of at the first booking request.
try {
  new Intl.DateTimeFormat('en-CA', { timeZone: raw.BUSINESS_TIMEZONE });
} catch {
  console.error(`Invalid BUSINESS_TIMEZONE: ${raw.BUSINESS_TIMEZONE}`);
  process.exit(1);
}

export const env = {
  ...raw,
  isProd: raw.NODE_ENV === 'production',
  clientOrigins: raw.CLIENT_ORIGINS.split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean),
  COOKIE_DOMAIN: raw.COOKIE_DOMAIN || undefined,
  ADMIN_EMAIL: raw.ADMIN_EMAIL || undefined,
  ADMIN_PASSWORD: raw.ADMIN_PASSWORD || undefined,
} as const;
