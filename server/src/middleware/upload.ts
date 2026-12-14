import type { RequestHandler } from 'express';
import multer from 'multer';
import { env } from '../config/env.js';
import { ERROR_CODES, HTTP_STATUS } from '../constants/index.js';
import { AppError } from '../utils/AppError.js';

const BYTES_PER_KB = 1_024;
const COVER_FIELD = 'cover';

// Covers are small and size-limited, so they stay in memory until they are written to GridFS.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_COVER_SIZE_KB * BYTES_PER_KB, files: 1 },
});

const requireCover: RequestHandler = (req, _res, next) => {
  if (!req.file) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.VALIDATION_ERROR,
      `A cover image is required in the "${COVER_FIELD}" field`,
    );
  }
  next();
};

export const uploadOptionalCover: RequestHandler = upload.single(COVER_FIELD);
export const uploadCover: RequestHandler[] = [uploadOptionalCover, requireCover];
