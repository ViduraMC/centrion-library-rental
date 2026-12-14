import mongoose, { type Types } from 'mongoose';
import {
  AVAILABILITY,
  COPY_STATUS,
  ERROR_CODES,
  FORMATS,
  HTTP_STATUS,
  type Category,
  type Format,
} from '../constants/index.js';
import { Book, type BookRecord } from '../models/Book.js';
import { BookCopy } from '../models/BookCopy.js';
import { Cart } from '../models/Cart.js';
import { AppError, notFound } from '../utils/AppError.js';
import { createBarcode } from '../utils/barcode.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import { buildPageMeta } from '../utils/response.js';
import type {
  AddCopiesInput,
  CreateBookInput,
  ListBooksQuery,
  UpdateBookInput,
} from '../validation/book.schemas.js';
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

interface CoverFile {
  buffer: Buffer;
  originalname: string;
}

const buildCopies = (book: Types.ObjectId | string, { format, count }: AddCopiesInput) =>
  Array.from({ length: count }, () => ({ book, format, barcode: createBarcode(format) }));

/** Saves the cover, the book and one record per copy. */
export const createBook = async (
  { copies, ...fields }: CreateBookInput,
  cover: CoverFile,
): Promise<BookView> => {
  const coverImageId = await saveCover(cover.buffer, cover.originalname);
  const bookId = new mongoose.Types.ObjectId();

  try {
    await mongoose.connection.transaction(async (session) => {
      await Book.create([{ _id: bookId, ...fields, coverImageId }], { session });
      await BookCopy.insertMany(
        copies.flatMap((entry) => buildCopies(bookId, entry)),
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

/** Changes the details of a book. Without a new cover the current one stays. */
export const updateBook = async (
  id: string,
  fields: UpdateBookInput,
  cover?: CoverFile,
): Promise<BookView> => {
  const coverImageId = cover && (await saveCover(cover.buffer, cover.originalname));
  const previous = await Book.findByIdAndUpdate(id, {
    ...fields,
    ...(coverImageId && { coverImageId }),
  }).lean();

  if (!previous) {
    if (coverImageId) await deleteCover(coverImageId);
    throw notFound('Book');
  }
  if (coverImageId) await deleteCover(previous.coverImageId);
  return getBook(id);
};

const copyIsOut = (message: string) =>
  new AppError(HTTP_STATUS.CONFLICT, ERROR_CODES.CONFLICT, message);

/**
 * Removes a book with its copies and cover, and takes it out of every cart. Past orders keep their
 * own copy of the title and fee. A book that a customer still has cannot be deleted.
 */
export const deleteBook = async (id: string): Promise<void> => {
  const book = await mongoose.connection.transaction(async (session) => {
    const deleted = await Book.findByIdAndDelete(id, { session }).lean();
    if (!deleted) throw notFound('Book');
    if (await BookCopy.exists({ book: id, status: COPY_STATUS.RENTED }).session(session)) {
      throw copyIsOut('This book cannot be deleted while customers still have copies of it');
    }
    await BookCopy.deleteMany({ book: id }, { session });
    await Cart.updateMany(
      { 'items.book': id },
      { $pull: { items: { book: id } }, $inc: { __v: 1 } },
      { session },
    );
    return deleted;
  });
  await deleteCover(book.coverImageId);
};

export const addCopies = async (bookId: string, input: AddCopiesInput): Promise<void> => {
  if (!(await Book.exists({ _id: bookId }))) throw notFound('Book');
  await BookCopy.insertMany(buildCopies(bookId, input));
};

/** Takes one copy out of the library, for example because it is lost or damaged. */
export const removeCopy = async (bookId: string, copyId: string): Promise<void> => {
  const copy = { _id: copyId, book: bookId };
  const { deletedCount } = await BookCopy.deleteOne({ ...copy, status: COPY_STATUS.AVAILABLE });
  if (deletedCount === 1) return;
  if (!(await BookCopy.exists(copy))) throw notFound('Copy');
  throw copyIsOut('A customer has this copy. Take it back before removing it');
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
