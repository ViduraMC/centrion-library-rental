import mongoose, { type ClientSession, Types } from 'mongoose';
import { env } from '../config/env.js';
import {
  COPY_STATUS,
  ERROR_CODES,
  HTTP_STATUS,
  RENTAL_STATUS,
  type Format,
  type RentalStatus,
} from '../constants/index.js';
import { Book } from '../models/Book.js';
import { BookCopy } from '../models/BookCopy.js';
import { Cart } from '../models/Cart.js';
import { Order, type OrderItemRecord, type OrderRecord } from '../models/Order.js';
import { AppError, notFound } from '../utils/AppError.js';
import { startOfDay } from '../utils/format.js';
import { buildPageMeta } from '../utils/response.js';
import type { PaginationQuery } from '../validation/common.js';
import type { CheckoutInput } from '../validation/order.schemas.js';
import type { PublicUser } from './auth.service.js';
import { sendRentalConfirmation } from './email.service.js';

export interface OrderView {
  id: string;
  status: RentalStatus;
  contactPhone: string;
  items: {
    bookId: string;
    title: string;
    author: string;
    format: Format;
    quantity: number;
    rentalFeeCents: number;
    barcodes: string[];
    /** The copies of this item that have not been returned yet. */
    barcodesOut: string[];
  }[];
  totalFeeCents: number;
  currency: string;
  orderDate: Date;
  dueDate: Date;
}

interface Shortage {
  bookId: string;
  title: string;
  format: Format;
  requested: number;
  available: number;
}

const getStatus = (dueDate: Date, copiesOut: number): RentalStatus => {
  if (copiesOut === 0) return RENTAL_STATUS.RETURNED;
  // A rental may be returned until the end of its due day.
  return dueDate < startOfDay(new Date()) ? RENTAL_STATUS.OVERDUE : RENTAL_STATUS.ACTIVE;
};

const toOrderView = (order: OrderRecord, barcodesOut: Set<string>): OrderView => ({
  id: order._id.toString(),
  status: getStatus(order.dueDate, barcodesOut.size),
  contactPhone: order.contactPhone,
  items: order.items.map((item) => ({
    bookId: item.book.toString(),
    title: item.title,
    author: item.author,
    format: item.format,
    quantity: item.quantity,
    rentalFeeCents: item.rentalFeeCents,
    barcodes: [...item.barcodes],
    barcodesOut: item.barcodes.filter((barcode) => barcodesOut.has(barcode)),
  })),
  totalFeeCents: order.totalFeeCents,
  currency: order.currency,
  orderDate: order.orderDate,
  dueDate: order.dueDate,
});

/** Adds to each order which of its copies are still out. */
export const toOrderViews = async (orders: OrderRecord[]): Promise<OrderView[]> => {
  const copies = await BookCopy.find({ order: { $in: orders.map(({ _id }) => _id) } })
    .select('barcode order')
    .lean();
  return orders.map((order) => {
    const ownCopies = copies.filter((copy) => copy.order?.equals(order._id));
    return toOrderView(order, new Set(ownCopies.map(({ barcode }) => barcode)));
  });
};

const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
};

/** Empties the cart and returns what was in it. */
const takeCartItems = async (userId: string, session: ClientSession) => {
  const cart = await Cart.findOneAndUpdate(
    { user: userId, 'items.0': { $exists: true } },
    // Raising the version makes a cart edit that is in progress fail instead of undoing this.
    { $set: { items: [] }, $inc: { __v: 1 } },
    { session, returnDocument: 'before' },
  );
  if (!cart) {
    throw new AppError(HTTP_STATUS.CONFLICT, ERROR_CODES.EMPTY_CART, 'Your cart is empty');
  }
  return cart.items;
};

/** Marks copies as rented for every cart item. Throws when any item is short, listing them all. */
const rentCopies = async (
  cartItems: Awaited<ReturnType<typeof takeCartItems>>,
  { userId, orderId, session }: { userId: string; orderId: Types.ObjectId; session: ClientSession },
): Promise<OrderItemRecord[]> => {
  const books = await Book.find({ _id: { $in: cartItems.map(({ book }) => book) } })
    .session(session)
    .lean();
  const booksById = new Map(books.map((book) => [book._id.toString(), book]));
  const orderItems: OrderItemRecord[] = [];
  const shortages: Shortage[] = [];

  for (const { book: bookId, format, quantity } of cartItems) {
    const book = booksById.get(bookId.toString());
    const copies = await BookCopy.find({ book: bookId, format, status: COPY_STATUS.AVAILABLE })
      .sort({ _id: 1 })
      .limit(quantity)
      .session(session)
      .lean();

    if (!book || copies.length < quantity) {
      shortages.push({
        bookId: bookId.toString(),
        title: book?.title ?? 'A book that is no longer offered',
        format,
        requested: quantity,
        available: copies.length,
      });
      continue;
    }

    await BookCopy.updateMany(
      { _id: { $in: copies.map(({ _id }) => _id) } },
      { status: COPY_STATUS.RENTED, borrower: userId, order: orderId },
      { session },
    );
    orderItems.push({
      book: bookId,
      title: book.title,
      author: book.author,
      format,
      quantity,
      rentalFeeCents: book.rentalFeeCents,
      barcodes: copies.map(({ barcode }) => barcode),
    });
  }

  if (shortages.length > 0) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.INSUFFICIENT_STOCK,
      'Some items in your cart are no longer available in this quantity',
      shortages,
    );
  }
  return orderItems;
};

/**
 * Turns the cart into an order. Everything happens in one transaction: the cart is emptied, the
 * copies are marked as rented and the order is saved, or nothing changes at all.
 *
 * If two customers try to take the same copy, MongoDB aborts one transaction with a write conflict
 * and runs it again. The second run sees the copy as rented, so a copy is never rented twice.
 */
const placeOrder = async (userId: string, contactPhone: string): Promise<OrderView> => {
  const order = await mongoose.connection.transaction(async (session) => {
    const orderId = new Types.ObjectId();
    const cartItems = await takeCartItems(userId, session);
    const items = await rentCopies(cartItems, { userId, orderId, session });
    const orderDate = new Date();

    return new Order({
      _id: orderId,
      user: userId,
      contactPhone,
      items,
      totalFeeCents: items.reduce((sum, item) => sum + item.rentalFeeCents * item.quantity, 0),
      currency: env.CURRENCY,
      orderDate,
      dueDate: addDays(orderDate, env.RENTAL_DAYS),
    }).save({ session });
  });
  return toOrderView(order, new Set(order.items.flatMap(({ barcodes }) => barcodes)));
};

/** Places the order and emails a confirmation. */
export const checkout = async (
  user: PublicUser,
  { contactPhone }: CheckoutInput,
): Promise<OrderView> => {
  const order = await placeOrder(user.id, contactPhone);
  // Not awaited: the customer should not have to wait for a slow mail server.
  void sendRentalConfirmation(user, order);
  return order;
};

export const listOrders = async (userId: string, { page, limit }: PaginationQuery) => {
  const filter = { user: userId };
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ orderDate: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);
  return { orders: await toOrderViews(orders), meta: buildPageMeta(page, limit, total) };
};

/** Finds an order of this user. Orders of other users look the same as missing ones. */
export const getOrder = async (userId: string, orderId: string): Promise<OrderView> => {
  const orders = await Order.find({ _id: orderId, user: userId }).lean();
  const [order] = await toOrderViews(orders);
  if (!order) throw notFound('Order');
  return order;
};
