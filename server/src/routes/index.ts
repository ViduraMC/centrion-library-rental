import { Router } from 'express';
import { configRouter } from './config.routes.js';

export const apiRouter = Router();

apiRouter.use('/config', configRouter);
