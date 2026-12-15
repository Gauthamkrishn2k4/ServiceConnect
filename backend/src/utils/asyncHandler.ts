import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ApiError } from './ApiError';
import type { AuthUser } from '../types';

type AsyncFn = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

/** Forwards rejected promises to the Express error handler (Express 4 does not do this itself). */
export const asyncHandler =
  (fn: AsyncFn): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

/** Returns the authenticated user or throws 401. Use inside controllers behind `authenticate`. */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw ApiError.unauthorized();
  return req.user;
}
