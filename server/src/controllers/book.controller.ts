import type { RequestHandler } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import { pipeline } from 'node:stream/promises';
import { HTTP_STATUS } from '../constants/index.js';
import * as bookService from '../services/book.service.js';
import { openCover } from '../services/cover.service.js';
import { sendSuccess } from '../utils/response.js';
import type {
  AddCopiesInput,
  CreateBookInput,
  ListBooksQuery,
  UpdateBookInput,
} from '../validation/book.schemas.js';
import type { CopyParams, IdParams } from '../validation/common.js';

export const listBooks: RequestHandler<ParamsDictionary, unknown, unknown, ListBooksQuery> = async (
  req,
  res,
) => {
  const { books, meta } = await bookService.listBooks(req.query);
  sendSuccess(res, books, { meta });
};

export const getBook: RequestHandler<IdParams> = async (req, res) => {
  sendSuccess(res, await bookService.getBook(req.params.id));
};

export const createBook: RequestHandler<ParamsDictionary, unknown, CreateBookInput> = async (
  req,
  res,
) => {
  if (!req.file) throw new Error('createBook must run after the upload middleware');
  const book = await bookService.createBook(req.body, req.file);
  sendSuccess(res, book, { status: HTTP_STATUS.CREATED });
};

export const updateBook: RequestHandler<IdParams, unknown, UpdateBookInput> = async (req, res) => {
  sendSuccess(res, await bookService.updateBook(req.params.id, req.body, req.file));
};

export const deleteBook: RequestHandler<IdParams> = async (req, res) => {
  await bookService.deleteBook(req.params.id);
  res.sendStatus(HTTP_STATUS.NO_CONTENT);
};

export const addCopies: RequestHandler<IdParams, unknown, AddCopiesInput> = async (req, res) => {
  await bookService.addCopies(req.params.id, req.body);
  const copies = await bookService.listCopies(req.params.id);
  sendSuccess(res, copies, { status: HTTP_STATUS.CREATED });
};

export const removeCopy: RequestHandler<CopyParams> = async (req, res) => {
  await bookService.removeCopy(req.params.id, req.params.copyId);
  res.sendStatus(HTTP_STATUS.NO_CONTENT);
};

export const listCopies: RequestHandler<IdParams> = async (req, res) => {
  sendSuccess(res, await bookService.listCopies(req.params.id));
};

export const getCover: RequestHandler<IdParams> = async (req, res) => {
  const { stream, contentType, length } = await openCover(req.params.id);
  res.set({
    'Content-Type': contentType,
    'Content-Length': String(length),
    // A cover never changes under the same id, so browsers may keep it.
    'Cache-Control': 'public, max-age=31536000, immutable',
    // Lets the client show covers when it runs on another origin.
    'Cross-Origin-Resource-Policy': 'cross-origin',
  });
  await pipeline(stream, res);
};
