import { Router } from 'express';
import { checkout, getOrder, listOrders } from '../controllers/order.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamsSchema, paginationSchema } from '../validation/common.js';
import { checkoutSchema } from '../validation/order.schemas.js';

export const orderRouter = Router();

orderRouter.use(requireAuth);
orderRouter.post('/', validate({ body: checkoutSchema }), checkout);
orderRouter.get('/', validate({ query: paginationSchema }), listOrders);
orderRouter.get('/:id', validate({ params: idParamsSchema }), getOrder);
