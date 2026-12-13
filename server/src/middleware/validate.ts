import type { RequestHandler } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import type { ZodType } from 'zod';

/** Parses the request with the given schemas and replaces the raw input with the typed result. */
export const validate =
  <Params = ParamsDictionary, Body = unknown, Query = unknown>(schemas: {
    params?: ZodType<Params>;
    body?: ZodType<Body>;
    query?: ZodType<Query>;
  }): RequestHandler<Params, unknown, Body, Query> =>
  (req, _res, next) => {
    if (schemas.params) req.params = schemas.params.parse(req.params);
    if (schemas.body) req.body = schemas.body.parse(req.body);
    if (schemas.query) {
      // req.query is a getter in Express 5, so it has to be redefined instead of assigned.
      Object.defineProperty(req, 'query', { value: schemas.query.parse(req.query) });
    }
    next();
  };
