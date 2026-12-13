import mongoose, { type Types } from 'mongoose';
import {
  AVAILABILITY,
  COPY_STATUS,
  FORMATS,
  type Category,
  type Format,
} from '../constants/index.js';
import { Book, type BookRecord } from '../models/Book.js';
import { BookCopy } from '../models/BookCopy.js';
import { notFound } from '../utils/AppError.js';
import { createBarcode } from '../utils/barcode.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import { buildPageMeta } from '../utils/response.js';
import type { CreateBookInput, ListBooksQuery } from '../validation/book.schemas.js';
import { deleteCover, saveCover } from './cover.service.js';

export interface FormatStock {
  format: Format;
  totalCopies: number;
  availableCopies: number;
}

export interface BookView {
  id: string;
  title: string;
  author: string;
  description: string;
  category: Category;
  rentalFeeCents: number;
  coverImageId: string;
  formats: FormatStock[];
  availableCopies: number;
}

/** Counts the total and available copies of each format, grouped by book id. */
export const getStockByBook = async (
  bookIds: Types.ObjectId[],
): Promise<Map<string, FormatStock[]>> => {
  const groups = await BookCopy.aggregate<FormatStock & { book: Types.ObjectId }>([
    { $match: { book: { $in: bookIds } } },
    {
      $group: {
        _id: { book: '$book', format: '$format' },
        totalCopies: { $sum: 1 },
        availableCopies: {
          $sum: { $cond: [{ $eq: ['$status', COPY_STATUS.AVAILABLE] }, 1, 0] },
        },
      },
    },
    {
      $project: {
        _id: 0,
        book: '$_id.book',
        format: '$_id.format',
        totalCopies: 1,
        availableCopies: 1,
      },
    },
  ]);

  const stock = new Map<string, FormatStock[]>();
  for (const { book, ...formatStock } of groups) {
    const key = book.toString();
    stock.set(key, [...(stock.get(key) ?? []), formatStock]);
  }
  for (const formats of stock.values()) {
    formats.sort((a, b) => FORMATS.indexOf(a.format) - FORMATS.indexOf(b.format));
  }
  return stock;
};

const toBookView = (book: BookRecord, formats: FormatStock[] = []): BookView => ({
  id: book._id.toString(),
  title: book.title,
  author: book.author,
  description: book.description,
  category: book.category,
  rentalFeeCents: book.rentalFeeCents,
  coverImageId: book.coverImageId.toString(),
  formats,
  availableCopies: formats.reduce((sum, { availableCopies }) => sum + availableCopies, 0),
});

const buildBookFilter = async ({ search, category, format, availability }: ListBooksQuery) => {
  const onlyAvailable = availability === AVAILABILITY.AVAILABLE;
  const pattern = search && new RegExp(escapeRegex(search), 'i');

  return {
    ...(category && { category }),
    ...(pattern && {
      $or: [{ title: pattern }, { author: pattern }, { description: pattern }],
    }),
    // Format and availability describe copies, and must hold for the same copy:
    // "available paperback" must not match a book whose only free copy is a hardcover.
    ...((format || onlyAvailable) && {
      _id: {
        $in: await BookCopy.distinct('book', {
          ...(format && { format }),
          ...(onlyAvailable && { status: COPY_STATUS.AVAILABLE }),
        }),
      },
    }),
  };
};

export const listBooks = async (query: ListBooksQuery) => {
  const { page, limit } = query;
  const filter = await buildBookFilter(query);
  const [books, total] = await Promise.all([
    Book.find(filter)
      // The id breaks ties, so a book never appears on two pages.
      .sort({ title: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Book.countDocuments(filter),
  ]);
  const stock = await getStockByBook(books.map(({ _id }) => _id));

  return {
    books: books.map((book) => toBookView(book, stock.get(book._id.toString()))),
    meta: buildPageMeta(page, limit, total),
  };
};

export const getBook = async (id: string): Promise<BookView> => {
  const book = await Book.findById(id).lean();
  if (!book) throw notFound('Book');
  const stock = await getStockByBook([book._id]);
  return toBookView(book, stock.get(id));
};

/** Saves the cover, the book and one record per copy. */
export const createBook = async (
  { copies, ...fields }: CreateBookInput,
  cover: { buffer: Buffer; originalname: string },
): Promise<BookView> => {
  const coverImageId = await saveCover(cover.buffer, cover.originalname);
  const bookId = new mongoose.Types.ObjectId();

  try {
    await mongoose.connection.transaction(async (session) => {
      await Book.create([{ _id: bookId, ...fields, coverImageId }], { session });
      await BookCopy.insertMany(
        copies.flatMap(({ format, count }) =>
          Array.from({ length: count }, () => ({
            book: bookId,
            format,
            barcode: createBarcode(format),
          })),
        ),
        { session },
      );
    });
  } catch (error) {
    // GridFS cannot take part in the transaction, so the orphaned cover is removed by hand.
    await deleteCover(coverImageId);
    throw error;
  }
  return getBook(bookId.toString());
};

/** Every copy of a book, with who has it and when it is due. For library staff only. */
export const listCopies = async (bookId: string) => {
  if (!(await Book.exists({ _id: bookId }))) throw notFound('Book');
  const copies = await BookCopy.find({ book: bookId })
    .sort({ format: 1, barcode: 1 })
    .populate<{ borrower: { _id: Types.ObjectId; name: string; email: string } | null }>(
      'borrower',
      'name email',
    )
    .populate<{ order: { _id: Types.ObjectId; dueDate: Date } | null }>('order', 'dueDate')
    .lean();

  return copies.map(({ _id, barcode, format, status, borrower, order }) => ({
    id: _id.toString(),
    barcode,
    format,
    status,
    borrower: borrower && {
      id: borrower._id.toString(),
      name: borrower.name,
      email: borrower.email,
    },
    orderId: order?._id.toString() ?? null,
    dueDate: order?.dueDate ?? null,
  }));
};
