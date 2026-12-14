import { Router } from 'express';
import {
  addCopies,
  createBook,
  deleteBook,
  getBook,
  getCover,
  listBooks,
  listCopies,
  removeCopy,
  updateBook,
} from '../controllers/book.controller.js';
import { requireAdmin } from '../middleware/auth.js';
import { uploadCover, uploadOptionalCover } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  addCopiesSchema,
  createBookSchema,
  listBooksSchema,
  updateBookSchema,
} from '../validation/book.schemas.js';
import { copyParamsSchema, idParamsSchema } from '../validation/common.js';

const params = idParamsSchema;

export const bookRouter = Router();

bookRouter.get('/', validate({ query: listBooksSchema }), listBooks);
bookRouter.get('/:id', validate({ params }), getBook);

bookRouter.post('/', requireAdmin, uploadCover, validate({ body: createBookSchema }), createBook);
bookRouter.patch(
  '/:id',
  requireAdmin,
  uploadOptionalCover,
  validate({ params, body: updateBookSchema }),
  updateBook,
);
bookRouter.delete('/:id', requireAdmin, validate({ params }), deleteBook);

bookRouter.get('/:id/copies', requireAdmin, validate({ params }), listCopies);
bookRouter.post(
  '/:id/copies',
  requireAdmin,
  validate({ params, body: addCopiesSchema }),
  addCopies,
);
bookRouter.delete(
  '/:id/copies/:copyId',
  requireAdmin,
  validate({ params: copyParamsSchema }),
  removeCopy,
);

export const coverRouter = Router();

coverRouter.get('/:id', validate({ params }), getCover);
