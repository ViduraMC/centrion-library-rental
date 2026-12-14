import type { RequestHandler } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import { HTTP_STATUS } from '../constants/index.js';
import { currentUser } from '../middleware/auth.js';
import * as orderService from '../services/order.service.js';
import { sendSuccess } from '../utils/response.js';
import type { IdParams, PaginationQuery } from '../validation/common.js';
import type { CheckoutInput } from '../validation/order.schemas.js';

export const checkout: RequestHandler<ParamsDictionary, unknown, CheckoutInput> = async (
  req,
  res,
) => {
  const order = await orderService.checkout(currentUser(req), req.body);
  sendSuccess(res, order, { status: HTTP_STATUS.CREATED });
};

export const listOrders: RequestHandler<
  ParamsDictionary,
  unknown,
  unknown,
  PaginationQuery
> = async (req, res) => {
  const { orders, meta } = await orderService.listOrders(currentUser(req).id, req.query);
  sendSuccess(res, orders, { meta });
};

export const getOrder: RequestHandler<IdParams> = async (req, res) => {
  sendSuccess(res, await orderService.getOrder(currentUser(req).id, req.params.id));
};
