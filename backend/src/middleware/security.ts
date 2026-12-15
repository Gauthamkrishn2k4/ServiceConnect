import type { RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

const tooMany = (message: string) => ({ success: false, message, code: 'RATE_LIMITED' });

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isProd ? 600 : 5000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooMany('Too many requests, please try again later'),
});

/** Brute-force protection for register/login. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isProd ? 30 : 1000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooMany('Too many attempts, please try again in a few minutes'),
});

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF defence in depth (on top of SameSite cookies): browsers always send an Origin header on
 * cross-site state-changing requests, so if one is present it must be an allowed origin.
 * Non-browser clients (curl, Postman, server-to-server) do not send Origin and are unaffected.
 */
export const originGuard: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();
  const origin = req.headers.origin;
  if (origin && !env.clientOrigins.includes(origin.replace(/\/$/, ''))) {
    return next(ApiError.forbidden('Request origin is not allowed', 'ORIGIN_NOT_ALLOWED'));
  }
  return next();
};
