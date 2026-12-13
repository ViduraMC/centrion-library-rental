import type { CookieOptions, RequestHandler, Response } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import { env } from '../config/env.js';
import { HTTP_STATUS } from '../constants/index.js';
import { AUTH_COOKIE, currentUser } from '../middleware/auth.js';
import {
  createToken,
  logInUser,
  registerUser,
  SESSION_SECONDS,
  type PublicUser,
} from '../services/auth.service.js';
import { sendSuccess } from '../utils/response.js';
import type { LoginInput, RegisterInput } from '../validation/auth.schemas.js';

const MS_PER_SECOND = 1_000;

// httpOnly keeps the token away from page scripts (XSS); SameSite blocks cross-site use (CSRF).
const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: env.NODE_ENV === 'production',
};

const startSession = (res: Response, user: PublicUser, status: number): void => {
  res.cookie(AUTH_COOKIE, createToken(user.id), {
    ...cookieOptions,
    maxAge: SESSION_SECONDS * MS_PER_SECOND,
  });
  sendSuccess(res, user, { status });
};

export const register: RequestHandler<ParamsDictionary, unknown, RegisterInput> = async (
  req,
  res,
) => {
  startSession(res, await registerUser(req.body), HTTP_STATUS.CREATED);
};

export const login: RequestHandler<ParamsDictionary, unknown, LoginInput> = async (req, res) => {
  startSession(res, await logInUser(req.body), HTTP_STATUS.OK);
};

export const logout: RequestHandler = (_req, res) => {
  res.clearCookie(AUTH_COOKIE, cookieOptions);
  res.sendStatus(HTTP_STATUS.NO_CONTENT);
};

export const getMe: RequestHandler = (req, res) => {
  sendSuccess(res, currentUser(req));
};
