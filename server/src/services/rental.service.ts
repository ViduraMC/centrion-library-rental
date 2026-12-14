import mongoose, { isValidObjectId, type Types } from 'mongoose';
import { COPY_STATUS, ERROR_CODES, HTTP_STATUS, RENTAL_STATUS } from '../constants/index.js';
import { Book } from '../models/Book.js';
import { BookCopy } from '../models/BookCopy.js';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { AppError, notFound } from '../utils/AppError.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import { startOfDay } from '../utils/format.js';
import { buildPageMeta } from '../utils/response.js';
import type { ListRentalsQuery, ReturnCopiesInput } from '../validation/rental.schemas.js';
import { toOrderViews, type OrderView } from './order.service.js';

/** An order as the library staff see it: with the customer who has the books. */
export interface RentalView extends OrderView {
  customer: { id: string; name: string; email: string } | null;
}

const RENTED = { status: COPY_STATUS.RENTED };

const findOpenOrderIds = () => BookCopy.distinct('order', RENTED);

const buildStatusFilter = async (status: ListRentalsQuery['status']) => {
  if (!status) return {};
  const openOrderIds = await findOpenOrderIds();
  if (status === RENTAL_STATUS.RETURNED) return { _id: { $nin: openOrderIds } };
  const today = startOfDay(new Date());
  return {
    _id: { $in: openOrderIds },
    dueDate: status === RENTAL_STATUS.OVERDUE ? { $lt: today } : { $gte: today },
  };
};

/** Staff look a rental up by customer, book title, order id or the barcode on the returned copy. */
const buildSearchFilter = async (search: string | undefined) => {
  if (!search) return {};
  const pattern = new RegExp(escapeRegex(search), 'i');
  const customers = await User.find({ $or: [{ name: pattern }, { email: pattern }] })
    .select('_id')
    .lean();
  return {
    $or: [
      { user: { $in: customers.map(({ _id }) => _id) } },
      { 'items.title': pattern },
      { 'items.barcodes': pattern },
      ...(isValidObjectId(search) ? [{ _id: search }] : []),
    ],
  };
};

const findRentals = async (
  filter: Record<string, unknown>,
  options: { sort?: Record<string, 1 | -1>; skip?: number; limit?: number } = {},
): Promise<RentalView[]> => {
  const orders = await Order.find(filter, null, options).lean();
  const [views, customers] = await Promise.all([
    toOrderViews(orders),
    User.find({ _id: { $in: orders.map(({ user }) => user) } }).lean(),
  ]);
  const customersById = new Map(customers.map((customer) => [customer._id.toString(), customer]));

  return views.map((view, index) => {
    const customer = customersById.get(orders[index]?.user.toString() ?? '');
    return {
      ...view,
      customer: customer
        ? { id: customer._id.toString(), name: customer.name, email: customer.email }
        : null,
    };
  });
};

export const listRentals = async ({ page, limit, search, status }: ListRentalsQuery) => {
  const filter = { $and: [await buildStatusFilter(status), await buildSearchFilter(search)] };
  const isOpen = status === RENTAL_STATUS.ACTIVE || status === RENTAL_STATUS.OVERDUE;
  const [rentals, total] = await Promise.all([
    findRentals(filter, {
      // Open rentals start with the most urgent one, other lists with the newest.
      sort: isOpen ? { dueDate: 1, _id: 1 } : { orderDate: -1, _id: -1 },
      skip: (page - 1) * limit,
      limit,
    }),
    Order.countDocuments(filter),
  ]);
  return { rentals, meta: buildPageMeta(page, limit, total) };
};

export const getRental = async (id: string): Promise<RentalView> => {
  const [rental] = await findRentals({ _id: id });
  if (!rental) throw notFound('Rental');
  return rental;
};

/** Puts copies of one rental back on the shelf. Either all given barcodes are returned or none. */
export const returnCopies = async (
  id: string,
  { barcodes }: ReturnCopiesInput,
): Promise<RentalView> => {
  await getRental(id);
  await mongoose.connection.transaction(async (session) => {
    const { modifiedCount } = await BookCopy.updateMany(
      { order: id, barcode: { $in: barcodes }, ...RENTED },
      { status: COPY_STATUS.AVAILABLE, borrower: null, order: null },
      { session },
    );
    if (modifiedCount !== barcodes.length) {
      throw new AppError(
        HTTP_STATUS.CONFLICT,
        ERROR_CODES.CONFLICT,
        'Some of these copies are not out on this rental. Please reload and check again',
      );
    }
  });
  return getRental(id);
};

/** The numbers at the top of the staff pages. */
export const getSummary = async () => {
  const openOrderIds: Types.ObjectId[] = (await findOpenOrderIds()).filter((id) => id !== null);
  const [books, copies, copiesOut, overdueRentals] = await Promise.all([
    Book.countDocuments(),
    BookCopy.countDocuments(),
    BookCopy.countDocuments(RENTED),
    Order.countDocuments({
      _id: { $in: openOrderIds },
      dueDate: { $lt: startOfDay(new Date()) },
    }),
  ]);
  return { books, copies, copiesOut, openRentals: openOrderIds.length, overdueRentals };
};
