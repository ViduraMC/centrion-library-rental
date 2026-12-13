import { createBook } from '../../src/services/book.service.js';
import type { CreateBookInput } from '../../src/validation/book.schemas.js';

/** A valid 1x1 PNG. */
export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

export const addBook = (overrides: Partial<CreateBookInput> = {}) =>
  createBook(
    {
      title: 'Madol Doova',
      author: 'Martin Wickramasinghe',
      description: 'Two boys run away to an island.',
      category: 'Fiction',
      rentalFeeCents: 25_000,
      copies: [{ format: 'Paperback', count: 2 }],
      ...overrides,
    },
    { buffer: PNG, originalname: 'cover.png' },
  );
