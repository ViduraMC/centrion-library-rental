import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import {
  createBook,
  getBook,
  getCover,
  listBooks,
  listCopies,
} from '../controllers/book.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { uploadCover } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { createBookSchema, listBooksSchema } from '../validation/book.schemas.js';
import { idParamsSchema } from '../validation/common.js';

const requireAdmin = [requireAuth, requireRole(ROLES.ADMIN)];

export const bookRouter = Router();

bookRouter.get('/', validate({ query: listBooksSchema }), listBooks);
bookRouter.post('/', requireAdmin, uploadCover, validate({ body: createBookSchema }), createBook);
bookRouter.get('/:id', validate({ params: idParamsSchema }), getBook);
bookRouter.get('/:id/copies', requireAdmin, validate({ params: idParamsSchema }), listCopies);

export const coverRouter = Router();

coverRouter.get('/:id', validate({ params: idParamsSchema }), getCover);
