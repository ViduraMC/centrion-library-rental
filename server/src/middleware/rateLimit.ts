import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { ERROR_CODES, HTTP_STATUS } from '../constants/index.js';
import { AppError } from '../utils/AppError.js';

const MS_PER_MINUTE = 60_000;

/** Slows down password guessing. Create one limiter per route so they count separately. */
export const createAuthRateLimiter = () =>
  rateLimit({
    windowMs: env.AUTH_RATE_LIMIT_WINDOW_MINUTES * MS_PER_MINUTE,
    limit: env.AUTH_RATE_LIMIT_MAX,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(
        new AppError(
          HTTP_STATUS.TOO_MANY_REQUESTS,
          ERROR_CODES.RATE_LIMITED,
          'Too many attempts. Please try again later',
        ),
      );
    },
  });
