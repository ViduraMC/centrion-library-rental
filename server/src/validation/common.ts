import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { env } from '../config/env.js';
import { FIELD_LIMITS } from '../constants/index.js';

export const objectId = z
  .string()
  .refine((value) => value.length === 24 && isValidObjectId(value), 'must be a valid id');

export const idParamsSchema = z.object({ id: objectId });
export type IdParams = z.infer<typeof idParamsSchema>;

export const copyParamsSchema = z.object({ id: objectId, copyId: objectId });
export type CopyParams = z.infer<typeof copyParamsSchema>;

export const paginationSchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(FIELD_LIMITS.PAGE_MAX).default(1),
  // A limit above the maximum is lowered to the maximum instead of being rejected.
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .default(env.DEFAULT_PAGE_SIZE)
    .transform((limit) => Math.min(limit, env.MAX_PAGE_SIZE)),
});
export type PaginationQuery = z.infer<typeof paginationSchema>;
