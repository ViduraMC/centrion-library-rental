import type { RequestHandler } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import { currentUser } from '../middleware/auth.js';
import * as cartService from '../services/cart.service.js';
import { sendSuccess } from '../utils/response.js';
import type {
  CartItemInput,
  MergeCartInput,
  UpdateCartItemInput,
} from '../validation/cart.schemas.js';
import type { IdParams } from '../validation/common.js';

export const getCart: RequestHandler = async (req, res) => {
  sendSuccess(res, await cartService.getCart(currentUser(req).id));
};

export const addCartItem: RequestHandler<ParamsDictionary, unknown, CartItemInput> = async (
  req,
  res,
) => {
  sendSuccess(res, await cartService.addCartItem(currentUser(req).id, req.body));
};

export const updateCartItem: RequestHandler<IdParams, unknown, UpdateCartItemInput> = async (
  req,
  res,
) => {
  const { id: userId } = currentUser(req);
  sendSuccess(res, await cartService.updateCartItem(userId, req.params.id, req.body.quantity));
};

export const removeCartItem: RequestHandler<IdParams> = async (req, res) => {
  sendSuccess(res, await cartService.removeCartItem(currentUser(req).id, req.params.id));
};

export const mergeCart: RequestHandler<ParamsDictionary, unknown, MergeCartInput> = async (
  req,
  res,
) => {
  sendSuccess(res, await cartService.mergeGuestCart(currentUser(req).id, req.body));
};
