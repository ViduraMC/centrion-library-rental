import { z } from 'zod';
import { FIELD_LIMITS, RENTAL_STATUS } from '../constants/index.js';
import { paginationSchema } from './common.js';

export const listRentalsSchema = paginationSchema.extend({
  search: z.string().trim().max(FIELD_LIMITS.SEARCH_MAX).optional(),
  status: z.enum(RENTAL_STATUS).optional(),
});
export type ListRentalsQuery = z.infer<typeof listRentalsSchema>;

const MAX_BARCODES = 500;
const MAX_BARCODE_LENGTH = 30;

export const returnCopiesSchema = z.strictObject({
  barcodes: z
    .array(z.string().trim().min(1).max(MAX_BARCODE_LENGTH))
    .min(1, 'must contain at least one barcode')
    .max(MAX_BARCODES)
    .refine((barcodes) => new Set(barcodes).size === barcodes.length, 'must not repeat a barcode'),
});
export type ReturnCopiesInput = z.infer<typeof returnCopiesSchema>;
