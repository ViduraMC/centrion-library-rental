import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { configRouter } from './config.routes.js';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/config', configRouter);
