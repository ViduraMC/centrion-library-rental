import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import { ERROR_CODES, HTTP_STATUS } from '../constants/index.js';
import { AppError } from '../utils/AppError.js';

const MONGO_DUPLICATE_KEY = 11_000;

const isBodyParserError = (error: unknown): error is Error & { type: string } =>
  error instanceof Error && 'type' in error && typeof error.type === 'string';

/** Translates library errors into an AppError. Anything unknown becomes a generic 500. */
const toAppError = (error: unknown): AppError => {
  if (error instanceof AppError) return error;

  if (error instanceof ZodError) {
    const details = error.issues.map(({ path, message }) => ({ field: path.join('.'), message }));
    return new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.VALIDATION_ERROR,
      'Please check the submitted values',
      details,
    );
  }

  const isTooLarge =
    (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') ||
    (isBodyParserError(error) && error.type === 'entity.too.large');
  if (isTooLarge) {
    return new AppError(
      HTTP_STATUS.PAYLOAD_TOO_LARGE,
      ERROR_CODES.PAYLOAD_TOO_LARGE,
      'The submitted data is too large',
    );
  }

  if (error instanceof multer.MulterError) {
    return new AppError(HTTP_STATUS.BAD_REQUEST, ERROR_CODES.VALIDATION_ERROR, error.message);
  }

  if (isBodyParserError(error) && error.type === 'entity.parse.failed') {
    return new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.VALIDATION_ERROR,
      'The request body is not valid JSON',
    );
  }

  const isWriteConflict =
    error instanceof mongoose.Error.VersionError ||
    (error instanceof mongoose.mongo.MongoServerError && error.code === MONGO_DUPLICATE_KEY);
  if (isWriteConflict) {
    return new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.CONFLICT,
      'This data was changed by another request. Please try again',
    );
  }

  return new AppError(
    HTTP_STATUS.INTERNAL_SERVER_ERROR,
    ERROR_CODES.INTERNAL_ERROR,
    'Something went wrong. Please try again',
  );
};

export const notFoundHandler: RequestHandler = (req) => {
  throw new AppError(
    HTTP_STATUS.NOT_FOUND,
    ERROR_CODES.NOT_FOUND,
    `Cannot ${req.method} ${req.path}`,
  );
};

/** Central error handler. Express 5 also forwards errors from async handlers to it. */
export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const { status, code, message, details } = toAppError(error);
  if (status === HTTP_STATUS.INTERNAL_SERVER_ERROR) {
    console.error(`${req.method} ${req.path} failed:`, error);
  }
  res
    .status(status)
    .json({ success: false, error: { code, message, ...(details !== undefined && { details }) } });
};
