import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { bookRouter, coverRouter } from './book.routes.js';
import { cartRouter } from './cart.routes.js';
import { configRouter } from './config.routes.js';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/books', bookRouter);
apiRouter.use('/covers', coverRouter);
apiRouter.use('/cart', cartRouter);
apiRouter.use('/config', configRouter);
