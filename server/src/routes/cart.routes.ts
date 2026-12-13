import { Router } from 'express';
import {
  addCartItem,
  getCart,
  mergeCart,
  removeCartItem,
  updateCartItem,
} from '../controllers/cart.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  cartItemSchema,
  mergeCartSchema,
  updateCartItemSchema,
} from '../validation/cart.schemas.js';
import { idParamsSchema } from '../validation/common.js';

export const cartRouter = Router();

cartRouter.use(requireAuth);
cartRouter.get('/', getCart);
cartRouter.post('/items', validate({ body: cartItemSchema }), addCartItem);
cartRouter.patch(
  '/items/:id',
  validate({ params: idParamsSchema, body: updateCartItemSchema }),
  updateCartItem,
);
cartRouter.delete('/items/:id', validate({ params: idParamsSchema }), removeCartItem);
cartRouter.post('/merge', validate({ body: mergeCartSchema }), mergeCart);
