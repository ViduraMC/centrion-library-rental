import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { BookCopy } from '../src/models/BookCopy.js';
import { Order } from '../src/models/Order.js';
import type { RentalView } from '../src/services/rental.service.js';
import { addToCart, CHECKOUT, orderOf, signUp } from './helpers/auth.js';
import { addBook, PNG } from './helpers/books.js';

const app = createApp();
const HOUR_MS = 60 * 60 * 1000;

const signUpAdmin = () => signUp(app, 'admin@example.com', 'admin');

/** A customer rents copies of a new book. */
const rent = async (email: string, quantity = 1, title = 'Madol Doova') => {
  const customer = await signUp(app, email);
  const book = await addBook({ title, copies: [{ format: 'Paperback', count: quantity }] });
  await addToCart(customer, book.id, quantity);
  const order = orderOf(await customer.post('/api/orders').send(CHECKOUT).expect(201));
  return { customer, book, order, barcodes: order.items.flatMap((item) => item.barcodes) };
};

const listIds = async (
  admin: Awaited<ReturnType<typeof signUp>>,
  query: Record<string, string> = {},
) => {
  const response = await admin.get('/api/rentals').query(query).expect(200);
  return (response.body as { data: RentalView[] }).data.map(({ id }) => id);
};

describe('rental desk', () => {
  it('is closed to guests and customers', async () => {
    const { customer, order, barcodes } = await rent('customer@example.com');
    await request(app).get('/api/rentals').expect(401);
    for (const path of ['', '/summary', `/${order.id}`]) {
      await customer.get(`/api/rentals${path}`).expect(403);
    }
    await customer.post(`/api/rentals/${order.id}/returns`).send({ barcodes }).expect(403);
    expect(await BookCopy.countDocuments({ status: 'rented' })).toBe(1);
  });

  it('finds rentals by customer, title, order id and barcode', async () => {
    const admin = await signUpAdmin();
    const first = await rent('kamala@example.com', 1, 'Village');
    const second = await rent('sunil@example.com', 1, 'Harbour');

    expect(await listIds(admin)).toEqual([second.order.id, first.order.id]);
    for (const search of ['KAMALA@', 'villag', first.order.id, first.barcodes[0] ?? '']) {
      expect(await listIds(admin, { search })).toEqual([first.order.id]);
    }
    expect(await listIds(admin, { search: '.*' })).toEqual([]);
  });

  it('separates active, overdue and returned rentals and counts them', async () => {
    const admin = await signUpAdmin();
    const active = await rent('active@example.com');
    const overdue = await rent('overdue@example.com');
    const returned = await rent('returned@example.com');
    await Order.updateOne(
      { _id: overdue.order.id },
      { dueDate: new Date(Date.now() - 24 * HOUR_MS) },
    );
    await admin
      .post(`/api/rentals/${returned.order.id}/returns`)
      .send({ barcodes: returned.barcodes })
      .expect(200);

    expect(await listIds(admin, { status: 'active' })).toEqual([active.order.id]);
    expect(await listIds(admin, { status: 'overdue' })).toEqual([overdue.order.id]);
    expect(await listIds(admin, { status: 'returned' })).toEqual([returned.order.id]);
    await admin.get('/api/rentals').query({ status: 'lost' }).expect(400);

    const summary = await admin.get('/api/rentals/summary').expect(200);
    expect(summary.body).toMatchObject({
      data: { books: 3, copies: 3, copiesOut: 2, openRentals: 2, overdueRentals: 1 },
    });
    const ownOrder = orderOf(await overdue.customer.get(`/api/orders/${overdue.order.id}`));
    expect(ownOrder.status).toBe('overdue');
  });

  it('is not overdue before the due day has ended', async () => {
    const { customer, order } = await rent('customer@example.com');
    // A moment ago is still today, except in the first second after midnight.
    await Order.updateOne({ _id: order.id }, { dueDate: new Date(Date.now() - 1) });
    expect(orderOf(await customer.get(`/api/orders/${order.id}`)).status).toBe('active');
  });

  it('takes copies back one by one, so that others can rent them', async () => {
    const admin = await signUpAdmin();
    const { customer, book, order, barcodes } = await rent('customer@example.com', 2);
    const [first = '', second = ''] = barcodes;
    const giveBack = (codes: string[]) =>
      admin.post(`/api/rentals/${order.id}/returns`).send({ barcodes: codes });

    expect(orderOf(await giveBack([first]).expect(200))).toMatchObject({
      status: 'active',
      customer: { email: 'customer@example.com' },
      items: [{ barcodes, barcodesOut: [second] }],
    });
    expect(await BookCopy.findOne({ barcode: first }).lean()).toMatchObject({
      status: 'available',
      borrower: null,
      order: null,
    });

    // One barcode is already back, so the other one must not be returned either.
    await giveBack([first, second]).expect(409);
    expect(await BookCopy.countDocuments({ status: 'rented' })).toBe(1);
    await giveBack([]).expect(400);
    await giveBack([second, second]).expect(400);

    expect(orderOf(await giveBack([second]).expect(200)).status).toBe('returned');

    // The same copy under a new order must not reopen the old one.
    await addToCart(customer, book.id, 2);
    await customer.post('/api/orders').send(CHECKOUT).expect(201);
    expect(orderOf(await admin.get(`/api/rentals/${order.id}`)).status).toBe('returned');
  });
});

describe('managing books', () => {
  const details = {
    title: 'New title',
    author: 'New author',
    description: 'New description',
    category: 'Academic',
    rentalFeeCents: '35000',
  };

  it('changes the details, with or without a new cover', async () => {
    const admin = await signUpAdmin();
    const book = await addBook();
    const kept = await admin.patch(`/api/books/${book.id}`).field(details).expect(200);
    expect(kept.body).toMatchObject({
      data: { title: 'New title', rentalFeeCents: 35_000, coverImageId: book.coverImageId },
    });

    const changed = await admin
      .patch(`/api/books/${book.id}`)
      .field(details)
      .attach('cover', PNG, 'new.png')
      .expect(200);
    const { coverImageId } = (changed.body as { data: { coverImageId: string } }).data;
    expect(coverImageId).not.toBe(book.coverImageId);
    await request(app).get(`/api/covers/${coverImageId}`).expect(200);
    await request(app).get(`/api/covers/${book.coverImageId}`).expect(404);

    await admin
      .patch(`/api/books/${book.id}`)
      .field({ ...details, title: ' ' })
      .expect(400);
    await admin.patch('/api/books/64b000000000000000000000').field(details).expect(404);
  });

  it('adds copies and removes only copies that are on the shelf', async () => {
    const admin = await signUpAdmin();
    const { book } = await rent('customer@example.com');
    const path = `/api/books/${book.id}/copies`;
    await admin.post(path).send({ format: 'Hardcover', count: 2 }).expect(201);
    await admin.post(path).send({ format: 'Hardcover', count: 0 }).expect(400);

    const copies = await BookCopy.find({ book: book.id }).sort({ format: 1 }).lean();
    expect(copies.map(({ format }) => format)).toEqual(['Hardcover', 'Hardcover', 'Paperback']);
    await admin.delete(`${path}/${String(copies[0]?._id)}`).expect(204);
    await admin.delete(`${path}/${String(copies[0]?._id)}`).expect(404);
    await admin.delete(`${path}/${String(copies[2]?._id)}`).expect(409);
    expect(await BookCopy.countDocuments({ book: book.id })).toBe(2);
  });

  it('deletes a book with its copies, cover and cart lines, but not while it is rented', async () => {
    const admin = await signUpAdmin();
    const { customer, book, order, barcodes } = await rent('customer@example.com');
    const other = await addBook({ title: 'Stays' });
    await admin
      .post(`/api/books/${book.id}/copies`)
      .send({ format: 'Paperback', count: 1 })
      .expect(201);
    await addToCart(customer, book.id);
    await addToCart(customer, other.id);

    await admin.delete(`/api/books/${book.id}`).expect(409);
    await request(app).get(`/api/books/${book.id}`).expect(200);

    await admin.post(`/api/rentals/${order.id}/returns`).send({ barcodes }).expect(200);
    await admin.delete(`/api/books/${book.id}`).expect(204);

    await request(app).get(`/api/books/${book.id}`).expect(404);
    await request(app).get(`/api/covers/${book.coverImageId}`).expect(404);
    expect(await BookCopy.countDocuments({ book: book.id })).toBe(0);
    // The rest of the cart can still be checked out, and the past order stays readable.
    const next = orderOf(await customer.post('/api/orders').send(CHECKOUT).expect(201));
    expect(next.items.map(({ title }) => title)).toEqual(['Stays']);
    expect(orderOf(await customer.get(`/api/orders/${order.id}`)).items).toHaveLength(1);
  });

  it('keeps customers away from every change', async () => {
    const customer = await signUp(app);
    const { id } = await addBook();
    const copy = await BookCopy.findOne({ book: id }).lean();
    await customer.patch(`/api/books/${id}`).field(details).expect(403);
    await customer.delete(`/api/books/${id}`).expect(403);
    await customer.post(`/api/books/${id}/copies`).send({ format: 'E-Book', count: 1 }).expect(403);
    await customer.delete(`/api/books/${id}/copies/${String(copy?._id)}`).expect(403);
  });
});
