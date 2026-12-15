import type { Request, RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';
import type { FieldError } from '../types';
import { ApiError } from '../utils/ApiError';

interface Schemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

/**
 * Runtime validation of untrusted input with Zod. On success the parsed (coerced, trimmed,
 * defaulted) values replace the originals so controllers only ever see validated data.
 */
export const validate =
  (schemas: Schemas): RequestHandler =>
  (req, _res, next) => {
    const errors: FieldError[] = [];

    for (const key of ['params', 'query', 'body'] as const) {
      const schema = schemas[key];
      if (!schema) continue;
      const result = schema.safeParse(req[key]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const path = issue.path.join('.');
          errors.push({ path: key === 'body' ? path : [key, path].filter(Boolean).join('.'), message: issue.message });
        }
        continue;
      }
      if (key === 'body') req.body = result.data;
      else if (key === 'query') req.query = result.data as Request['query'];
      else req.params = result.data as Request['params'];
    }

    if (errors.length > 0) return next(ApiError.validation(errors));
    return next();
  };
