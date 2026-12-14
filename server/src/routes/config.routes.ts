import { Router } from 'express';
import { env } from '../config/env.js';
import { CATEGORIES, FIELD_LIMITS, FORMATS } from '../constants/index.js';
import { sendSuccess } from '../utils/response.js';

export const configRouter = Router();

/** Public settings, so the client never repeats business values or field limits. */
configRouter.get('/', (_req, res) => {
  sendSuccess(res, {
    categories: CATEGORIES,
    formats: FORMATS,
    currency: env.CURRENCY,
    rentalDays: env.RENTAL_DAYS,
    maxQuantityPerLine: env.MAX_QUANTITY_PER_LINE,
    maxCartLines: env.MAX_CART_LINES,
    rentalFeeMinCents: env.RENTAL_FEE_MIN_CENTS,
    rentalFeeMaxCents: env.RENTAL_FEE_MAX_CENTS,
    maxCoverSizeKb: env.MAX_COVER_SIZE_KB,
    fieldLimits: FIELD_LIMITS,
  });
});
