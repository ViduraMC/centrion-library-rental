import type { Request, RequestHandler } from 'express';
import { ERROR_CODES, HTTP_STATUS, ROLES, type Role } from '../constants/index.js';
import { findUserByToken, type PublicUser } from '../services/auth.service.js';
import { AppError } from '../utils/AppError.js';

export const AUTH_COOKIE = 'token';

declare module 'express-serve-static-core' {
  interface Request {
    user?: PublicUser;
  }
}

const unauthenticated = () =>
  new AppError(HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.UNAUTHENTICATED, 'Please log in to continue');

/** Loads the user on every request, so role changes and deleted accounts apply at once. */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const { [AUTH_COOKIE]: token } = req.cookies as Record<string, unknown>;
  const user = typeof token === 'string' ? await findUserByToken(token) : null;
  if (!user) throw unauthenticated();
  req.user = user;
  next();
};

export const requireRole =
  (role: Role): RequestHandler =>
  (req, _res, next) => {
    if (currentUser(req).role !== role) {
      throw new AppError(
        HTTP_STATUS.FORBIDDEN,
        ERROR_CODES.FORBIDDEN,
        'You are not allowed to do this',
      );
    }
    next();
  };

/** The signed-in user. Only use it behind requireAuth. */
export const currentUser = (req: Pick<Request, 'user'>): PublicUser => {
  if (!req.user) throw unauthenticated();
  return req.user;
};

export const requireAdmin: RequestHandler[] = [requireAuth, requireRole(ROLES.ADMIN)];
