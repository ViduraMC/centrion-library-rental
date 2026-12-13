import { Types } from 'mongoose';
import { env } from '../config/env.js';
import { ERROR_CODES, HTTP_STATUS, type Format } from '../constants/index.js';
import { Book } from '../models/Book.js';
import { Cart } from '../models/Cart.js';
import { AppError, notFound } from '../utils/AppError.js';
import type { CartItemInput, MergeCartInput } from '../validation/cart.schemas.js';
import { getStockByBook } from './book.service.js';

export interface CartLineView {
  id: string;
  bookId: string;
  title: string;
  author: string;
  coverImageId: string;
  format: Format;
  quantity: number;
  availableCopies: number;
  rentalFeeCents: number;
  lineTotalCents: number;
}

export interface CartView {
  items: CartLineView[];
  totalFeeCents: number;
}

/** Returns the user's cart and creates an empty one the first time. */
const loadCart = (userId: string) =>
  Cart.findOneAndUpdate({ user: userId }, {}, { upsert: true, returnDocument: 'after' }).orFail();

type CartDocument = Awaited<ReturnType<typeof loadCart>>;

const toCartView = async (cart: CartDocument): Promise<CartView> => {
  const bookIds = cart.items.map(({ book }) => book);
  const [books, stock] = await Promise.all([
    Book.find({ _id: { $in: bookIds } }).lean(),
    getStockByBook(bookIds),
  ]);
  const booksById = new Map(books.map((book) => [book._id.toString(), book]));

  const items = cart.items.flatMap((item): CartLineView[] => {
    const bookId = item.book.toString();
    const book = booksById.get(bookId);
    if (!book) return [];
    const formatStock = stock.get(bookId)?.find(({ format }) => format === item.format);
    return [
      {
        id: item._id.toString(),
        bookId,
        title: book.title,
        author: book.author,
        coverImageId: book.coverImageId.toString(),
        format: item.format,
        quantity: item.quantity,
        availableCopies: formatStock?.availableCopies ?? 0,
        rentalFeeCents: book.rentalFeeCents,
        lineTotalCents: book.rentalFeeCents * item.quantity,
      },
    ];
  });

  return { items, totalFeeCents: items.reduce((sum, item) => sum + item.lineTotalCents, 0) };
};

const findLine = (cart: CartDocument, bookId: string, format: Format) =>
  cart.items.find((item) => item.book.toString() === bookId && item.format === format);

const cartLimitError = (message: string) =>
  new AppError(HTTP_STATUS.CONFLICT, ERROR_CODES.CART_LIMIT, message);

/** Throws unless the quantity is allowed and enough copies are on the shelf right now. */
const assertQuantityAllowed = async (
  bookId: string,
  format: Format,
  quantity: number,
): Promise<void> => {
  const stock = await getStockByBook([new Types.ObjectId(bookId)]);
  const formatStock = stock.get(bookId)?.find((entry) => entry.format === format);
  if (!formatStock) throw notFound('Book in this format');

  if (quantity > env.MAX_QUANTITY_PER_LINE) {
    throw cartLimitError(`You can rent at most ${env.MAX_QUANTITY_PER_LINE} copies of one format`);
  }
  if (quantity > formatStock.availableCopies) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.INSUFFICIENT_STOCK,
      `Only ${formatStock.availableCopies} ${format} copies are available`,
      { availableCopies: formatStock.availableCopies },
    );
  }
};

export const getCart = async (userId: string): Promise<CartView> =>
  toCartView(await loadCart(userId));

export const addCartItem = async (userId: string, input: CartItemInput): Promise<CartView> => {
  const { bookId, format, quantity } = input;
  const cart = await loadCart(userId);
  const line = findLine(cart, bookId, format);
  const newQuantity = (line?.quantity ?? 0) + quantity;
  await assertQuantityAllowed(bookId, format, newQuantity);

  if (line) {
    line.quantity = newQuantity;
  } else {
    if (cart.items.length >= env.MAX_CART_LINES) {
      throw cartLimitError(`A cart can hold at most ${env.MAX_CART_LINES} different items`);
    }
    cart.items.push({ book: new Types.ObjectId(bookId), format, quantity });
  }
  return toCartView(await cart.save());
};

export const updateCartItem = async (
  userId: string,
  itemId: string,
  quantity: number,
): Promise<CartView> => {
  const cart = await loadCart(userId);
  const line = cart.items.id(itemId);
  if (!line) throw notFound('Cart item');
  await assertQuantityAllowed(line.book.toString(), line.format, quantity);
  line.quantity = quantity;
  return toCartView(await cart.save());
};

export const removeCartItem = async (userId: string, itemId: string): Promise<CartView> => {
  const cart = await loadCart(userId);
  const line = cart.items.id(itemId);
  if (!line) throw notFound('Cart item');
  line.deleteOne();
  return toCartView(await cart.save());
};

/**
 * Adds a guest cart to the user's cart after login. Login should never fail because of an old
 * guest cart, so quantities are lowered to what is allowed instead of being rejected.
 * `isAdjusted` tells the client that something did not fit.
 */
export const mergeGuestCart = async (
  userId: string,
  { items }: MergeCartInput,
): Promise<{ cart: CartView; isAdjusted: boolean }> => {
  const cart = await loadCart(userId);
  const stock = await getStockByBook(items.map(({ bookId }) => new Types.ObjectId(bookId)));
  let isAdjusted = false;

  for (const { bookId, format, quantity } of items) {
    const available =
      stock.get(bookId)?.find((entry) => entry.format === format)?.availableCopies ?? 0;
    const line = findLine(cart, bookId, format);
    const current = line?.quantity ?? 0;
    const wanted = current + quantity;
    const allowed = Math.min(wanted, available, env.MAX_QUANTITY_PER_LINE);
    if (allowed < wanted) isAdjusted = true;
    if (allowed <= current) continue;

    if (line) {
      line.quantity = allowed;
    } else if (cart.items.length < env.MAX_CART_LINES) {
      cart.items.push({ book: new Types.ObjectId(bookId), format, quantity: allowed });
    } else {
      isAdjusted = true;
    }
  }
  return { cart: await toCartView(await cart.save()), isAdjusted };
};
