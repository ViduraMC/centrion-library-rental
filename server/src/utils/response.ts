import type { Response } from 'express';
import { HTTP_STATUS } from '../constants/index.js';

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const buildPageMeta = (page: number, limit: number, total: number): PageMeta => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

export const sendSuccess = (
  res: Response,
  data: unknown,
  options: { status?: number; meta?: PageMeta } = {},
): void => {
  const { status = HTTP_STATUS.OK, meta } = options;
  res.status(status).json({ success: true, data, ...(meta && { meta }) });
};
