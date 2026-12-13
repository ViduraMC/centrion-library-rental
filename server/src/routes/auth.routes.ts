import { Router } from 'express';
import { getMe, login, logout, register } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { createAuthRateLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../validation/auth.schemas.js';

export const authRouter = Router();

authRouter.post('/register', createAuthRateLimiter(), validate({ body: registerSchema }), register);
authRouter.post('/login', createAuthRateLimiter(), validate({ body: loginSchema }), login);
authRouter.post('/logout', logout);
authRouter.get('/me', requireAuth, getMe);
