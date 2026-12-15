import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import type { ApiFailure, FieldError } from '../types';
import { ApiError } from '../utils/ApiError';
import { isDuplicateKeyError } from '../utils/misc';

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl.split('?')[0]}`, 'ROUTE_NOT_FOUND'));
};

function send(res: Parameters<ErrorRequestHandler>[2], status: number, body: ApiFailure) {
  return res.status(status).json(body);
}

/** Single place that converts every failure into the standard { success:false, ... } envelope. */
export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof ApiError) {
    return send(res, err.statusCode, {
      success: false,
      message: err.message,
      code: err.code,
      errors: err.errors,
    });
  }

  if (err instanceof ZodError) {
    const errors: FieldError[] = err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
    return send(res, 422, { success: false, message: 'Validation failed', code: 'VALIDATION_ERROR', errors });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const errors: FieldError[] = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message }));
    return send(res, 422, { success: false, message: 'Validation failed', code: 'VALIDATION_ERROR', errors });
  }

  if (err instanceof mongoose.Error.CastError) {
    return send(res, 400, { success: false, message: `Invalid ${err.path}`, code: 'INVALID_ID' });
  }

  if (isDuplicateKeyError(err)) {
    const keyPattern = (err as { keyPattern?: Record<string, unknown> }).keyPattern ?? {};
    if ('email' in keyPattern) {
      return send(res, 409, {
        success: false,
        message: 'An account with this email already exists',
        code: 'EMAIL_TAKEN',
        errors: [{ path: 'email', message: 'Email is already registered' }],
      });
    }
    if ('name' in keyPattern) {
      return send(res, 409, {
        success: false,
        message: 'A category with this name already exists',
        code: 'DUPLICATE',
        errors: [{ path: 'name', message: 'Name is already in use' }],
      });
    }
    return send(res, 409, { success: false, message: 'Duplicate value', code: 'DUPLICATE' });
  }

  if (err instanceof jwt.JsonWebTokenError || err instanceof jwt.TokenExpiredError) {
    return send(res, 401, { success: false, message: 'Your session is invalid or has expired', code: 'INVALID_TOKEN' });
  }

  // body-parser errors (malformed JSON, payload too large)
  const httpErr = err as { type?: string; status?: number };
  if (httpErr.type === 'entity.parse.failed') {
    return send(res, 400, { success: false, message: 'Malformed JSON body', code: 'INVALID_JSON' });
  }
  if (httpErr.type === 'entity.too.large') {
    return send(res, 413, { success: false, message: 'Request body is too large', code: 'PAYLOAD_TOO_LARGE' });
  }

  console.error('Unexpected error:', err);
  return send(res, 500, {
    success: false,
    message: env.isProd ? 'Something went wrong on our side' : err instanceof Error ? err.message : 'Internal server error',
    code: 'INTERNAL_ERROR',
  });
};
