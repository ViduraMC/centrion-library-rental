import { z } from 'zod';
import { env } from '../config/env.js';
import { FORMATS } from '../constants/index.js';
import { objectId } from './common.js';

const quantity = z.number().int().min(1).max(env.MAX_QUANTITY_PER_LINE);

export const cartItemSchema = z.strictObject({
  bookId: objectId,
  format: z.enum(FORMATS),
  quantity,
});
export type CartItemInput = z.infer<typeof cartItemSchema>;

export const updateCartItemSchema = z.strictObject({ quantity });
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;

export const mergeCartSchema = z.strictObject({
  items: z.array(cartItemSchema).max(env.MAX_CART_LINES),
});
export type MergeCartInput = z.infer<typeof mergeCartSchema>;
