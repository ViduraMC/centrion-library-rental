import { Router } from 'express';
import {
  getRental,
  getSummary,
  listRentals,
  returnCopies,
} from '../controllers/rental.controller.js';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamsSchema } from '../validation/common.js';
import { listRentalsSchema, returnCopiesSchema } from '../validation/rental.schemas.js';

/** The rental desk: every customer's rentals, for library staff only. */
export const rentalRouter = Router();

rentalRouter.use(requireAdmin);
rentalRouter.get('/', validate({ query: listRentalsSchema }), listRentals);
rentalRouter.get('/summary', getSummary);
rentalRouter.get('/:id', validate({ params: idParamsSchema }), getRental);
rentalRouter.post(
  '/:id/returns',
  validate({ params: idParamsSchema, body: returnCopiesSchema }),
  returnCopies,
);
