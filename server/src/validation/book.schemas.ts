import { z } from 'zod';
import { env } from '../config/env.js';
import { AVAILABILITY, CATEGORIES, FIELD_LIMITS, FORMATS } from '../constants/index.js';
import { paginationSchema } from './common.js';

export const listBooksSchema = paginationSchema.extend({
  search: z.string().trim().max(FIELD_LIMITS.SEARCH_MAX).optional(),
  category: z.enum(CATEGORIES).optional(),
  format: z.enum(FORMATS).optional(),
  availability: z.enum(AVAILABILITY).default(AVAILABILITY.ALL),
});
export type ListBooksQuery = z.infer<typeof listBooksSchema>;

const text = (maxLength: number) =>
  z.string().trim().normalize().min(1, 'is required').max(maxLength);

/** Copies of one format to add to a book. */
export const addCopiesSchema = z.strictObject({
  format: z.enum(FORMATS),
  count: z.number().int().min(1).max(FIELD_LIMITS.COPIES_PER_FORMAT_MAX),
});
export type AddCopiesInput = z.infer<typeof addCopiesSchema>;

const copiesSchema = z
  .array(addCopiesSchema)
  .min(1, 'must contain at least one format')
  .refine(
    (copies) => new Set(copies.map(({ format }) => format)).size === copies.length,
    'must list each format only once',
  );

const parseJson = (value: string, context: z.RefinementCtx): unknown => {
  try {
    return JSON.parse(value);
  } catch {
    context.addIssue({ code: 'custom', message: 'must be valid JSON' });
    return z.NEVER;
  }
};

/** Book fields as sent in a multipart form, where every value arrives as text. */
export const createBookSchema = z.strictObject({
  title: text(FIELD_LIMITS.TITLE_MAX),
  author: text(FIELD_LIMITS.AUTHOR_MAX),
  description: text(FIELD_LIMITS.DESCRIPTION_MAX),
  category: z.enum(CATEGORIES),
  rentalFeeCents: z.coerce
    .number()
    .int()
    .min(env.RENTAL_FEE_MIN_CENTS)
    .max(env.RENTAL_FEE_MAX_CENTS),
  // JSON text, for example [{"format":"Paperback","count":3}]
  copies: z.string().transform(parseJson).pipe(copiesSchema),
});
export type CreateBookInput = z.infer<typeof createBookSchema>;

/** Copies have their own routes, because each one may be out with a customer. */
export const updateBookSchema = createBookSchema.omit({ copies: true });
export type UpdateBookInput = z.infer<typeof updateBookSchema>;
