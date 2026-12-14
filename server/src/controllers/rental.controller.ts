import type { RequestHandler } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import * as rentalService from '../services/rental.service.js';
import { sendSuccess } from '../utils/response.js';
import type { IdParams } from '../validation/common.js';
import type { ListRentalsQuery, ReturnCopiesInput } from '../validation/rental.schemas.js';

export const listRentals: RequestHandler<
  ParamsDictionary,
  unknown,
  unknown,
  ListRentalsQuery
> = async (req, res) => {
  const { rentals, meta } = await rentalService.listRentals(req.query);
  sendSuccess(res, rentals, { meta });
};

export const getRental: RequestHandler<IdParams> = async (req, res) => {
  sendSuccess(res, await rentalService.getRental(req.params.id));
};

export const returnCopies: RequestHandler<IdParams, unknown, ReturnCopiesInput> = async (
  req,
  res,
) => {
  sendSuccess(res, await rentalService.returnCopies(req.params.id, req.body));
};

export const getSummary: RequestHandler = async (_req, res) => {
  sendSuccess(res, await rentalService.getSummary());
};
