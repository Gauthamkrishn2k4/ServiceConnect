import type { Request, RequestHandler } from 'express';
import { User } from '../models';
import type { Role } from '../types';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { AUTH_COOKIE, verifyToken } from '../utils/token';

function extractToken(req: Request): string | undefined {
  const cookieToken = (req.cookies as Record<string, string> | undefined)?.[AUTH_COOKIE];
  if (cookieToken) return cookieToken;
  // Bearer fallback is handy for API clients (Postman, tests); browsers use the HttpOnly cookie.
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return undefined;
}

/**
 * Verifies the JWT and then re-loads the user so that role changes and suspensions
 * take effect immediately instead of waiting for the token to expire.
 */
export const authenticate: RequestHandler = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) throw ApiError.unauthorized('Authentication required');

  let userId: string;
  try {
    userId = verifyToken(token).sub;
  } catch {
    throw ApiError.unauthorized('Your session is invalid or has expired', 'INVALID_TOKEN');
  }

  const user = await User.findById(userId).select('name email role accountStatus');
  if (!user) throw ApiError.unauthorized('Your session is invalid or has expired', 'INVALID_TOKEN');
  if (user.accountStatus !== 'ACTIVE') {
    throw ApiError.forbidden('Your account has been suspended', 'ACCOUNT_SUSPENDED');
  }

  req.user = { id: user.id as string, role: user.role, name: user.name, email: user.email };
  next();
});

/** Authorization is always enforced here on the server; frontend checks are only for UX. */
export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden('You do not have permission to access this resource'));
    }
    return next();
  };
