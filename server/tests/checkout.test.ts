import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { mailer } from '../src/config/mailer.js';
import { BookCopy } from '../src/models/BookCopy.js';
import { Order } from '../src/models/Order.js';
import { User } from '../src/models/User.js';
import type { CartView } from '../src/services/cart.service.js';
import { addToCart, CHECKOUT, orderOf, signUp } from './helpers/auth.js';
import { addBook } from './helpers/books.js';

const app = createApp();
const DAY_MS = 24 * 60 * 60 * 1000;

type Agent = Awaited<ReturnType<typeof signUp>>;

const cartSize = async (agent: Agent) => {
  const response = await agent.get('/api/cart').expect(200);
  return (response.body as { data: CartView }).data.items.length;
};

describe('POST /api/orders', () => {
  it('requires a login', async () => {
    await request(app).post('/api/orders').send(CHECKOUT).expect(401);
  });

  it('saves the order, marks the exact copies as rented and empties the cart', async () => {
    const agent = await signUp(app);
    const novel = await addBook({ title: 'Novel', rentalFeeCents: 25_000 });
    const textbook = await addBook({
      title: 'Textbook',
      rentalFeeCents: 40_000,
      copies: [{ format: 'Hardcover', count: 1 }],
    });
    await addToCart(agent, novel.id, 2);
    await addToCart(agent, textbook.id, 1, 'Hardcover');

    const order = orderOf(await agent.post('/api/orders').send(CHECKOUT).expect(201));

    expect(order).toMatchObject({
      totalFeeCents: 90_000,
      currency: 'LKR',
      items: [
        { title: 'Novel', format: 'Paperback', quantity: 2, rentalFeeCents: 25_000 },
        { title: 'Textbook', format: 'Hardcover', quantity: 1, rentalFeeCents: 40_000 },
      ],
    });
    const rentedFor = new Date(order.dueDate).getTime() - new Date(order.orderDate).getTime();
    expect(rentedFor).toBe(14 * DAY_MS);

    const rented = await BookCopy.find({ status: 'rented' }).lean();
    const { _id: userId } = await User.findOne().orFail();
    expect(rented.map(({ barcode }) => barcode).sort()).toEqual(
      order.items.flatMap(({ barcodes }) => barcodes).sort(),
    );
    for (const copy of rented) {
      expect(copy.borrower).toEqual(userId);
      expect(copy.order?.toString()).toBe(order.id);
    }
    expect(await cartSize(agent)).toBe(0);
  });

  it('needs a valid phone number and the accepted terms', async () => {
    const agent = await signUp(app);
    const { id } = await addBook();
    await addToCart(agent, id);

    for (const invalid of [
      {},
      { ...CHECKOUT, contactPhone: '12345' },
      { ...CHECKOUT, contactPhone: 'call me maybe' },
      { ...CHECKOUT, hasAcceptedTerms: false },
    ]) {
      await agent.post('/api/orders').send(invalid).expect(400);
    }
    expect(await cartSize(agent)).toBe(1);

    const order = orderOf(await agent.post('/api/orders').send(CHECKOUT).expect(201));
    expect(order).toMatchObject({ contactPhone: '0771234567', status: 'active' });
  });

  it('rejects an empty cart', async () => {
    const agent = await signUp(app);
    const response = await agent.post('/api/orders').send(CHECKOUT).expect(409);
    expect(response.body).toMatchObject({ error: { code: 'EMPTY_CART' } });
  });

  it('changes nothing when one of the items is out of stock', async () => {
    const agent = await signUp(app);
    const inStock = await addBook({ title: 'In stock' });
    const soldOut = await addBook({ title: 'Sold out' });
    await addToCart(agent, inStock.id);
    await addToCart(agent, soldOut.id, 2);
    await BookCopy.updateOne({ book: soldOut.id }, { status: 'rented' });

    const response = await agent.post('/api/orders').send(CHECKOUT).expect(409);

    expect(response.body).toMatchObject({
      error: {
        code: 'INSUFFICIENT_STOCK',
        details: [{ title: 'Sold out', requested: 2, available: 1 }],
      },
    });
    expect(await Order.countDocuments()).toBe(0);
    expect(await BookCopy.countDocuments({ status: 'rented' })).toBe(1);
    expect(await cartSize(agent)).toBe(2);
  });

  it('never rents the same copy twice when several customers check out at once', async () => {
    const copies = 2;
    const { id } = await addBook({ copies: [{ format: 'Paperback', count: copies }] });
    const agents = await Promise.all(
      ['a', 'b', 'c', 'd', 'e'].map((name) => signUp(app, `${name}@example.com`)),
    );
    await Promise.all(agents.map((agent) => addToCart(agent, id)));

    const responses = await Promise.all(
      agents.map((agent) => agent.post('/api/orders').send(CHECKOUT)),
    );

    const statuses = responses.map(({ status }) => status).sort();
    expect(statuses).toEqual([201, 201, 409, 409, 409]);
    const barcodes = responses
      .filter(({ status }) => status === 201)
      .flatMap((response) => orderOf(response).items.flatMap((item) => item.barcodes));
    expect(new Set(barcodes).size).toBe(copies);
  });

  it('creates one order when the same cart is submitted twice', async () => {
    const agent = await signUp(app);
    const { id } = await addBook();
    await addToCart(agent, id);

    const responses = await Promise.all([
      agent.post('/api/orders').send(CHECKOUT),
      agent.post('/api/orders').send(CHECKOUT),
    ]);

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
    expect(await Order.countDocuments()).toBe(1);
  });
});

describe('confirmation email', () => {
  const checkOut = async () => {
    const agent = await signUp(app);
    const { id } = await addBook({ title: 'Salt & <Pepper>' });
    await addToCart(agent, id, 2);
    return orderOf(await agent.post('/api/orders').send(CHECKOUT).expect(201));
  };

  it('contains the summary, order id, rental date and due date', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const order = await checkOut();

    await vi.waitFor(() => expect(mailer.sendMail).toHaveBeenCalledOnce());
    const message = vi.mocked(mailer.sendMail).mock.calls[0]?.[0];
    expect(message?.to).toEqual({ name: 'Nimal Perera', address: 'nimal@example.com' });

    const dateFormat = new Intl.DateTimeFormat('en-GB', {
      dateStyle: 'long',
      timeZone: 'Asia/Colombo',
    });
    for (const part of [
      'Salt & <Pepper>',
      '(Paperback) x 2',
      'Total fee: LKR 500.00',
      `Order ID: ${order.id}`,
      `Rental date: ${dateFormat.format(new Date(order.orderDate))}`,
      `Due date: ${dateFormat.format(new Date(order.dueDate))}`,
    ]) {
      expect(message?.text).toContain(part);
    }
    expect(message?.html).toContain('Salt &amp; &lt;Pepper&gt;');
  });

  it('does not fail the order when the email cannot be sent', async () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(mailer.sendMail).mockRejectedValueOnce(new Error('SMTP is down'));

    const order = await checkOut();

    expect(await Order.countDocuments({ _id: order.id })).toBe(1);
    await vi.waitFor(() =>
      expect(logError).toHaveBeenCalledWith(expect.stringContaining(order.id), expect.any(Error)),
    );
  });
});

describe('GET /api/orders', () => {
  it('shows users their own orders only', async () => {
    const owner = await signUp(app, 'owner@example.com');
    const stranger = await signUp(app, 'stranger@example.com');
    const { id } = await addBook();
    await addToCart(owner, id);
    const order = orderOf(await owner.post('/api/orders').send(CHECKOUT).expect(201));

    const list = await owner.get('/api/orders').expect(200);
    expect(list.body).toMatchObject({ data: [{ id: order.id }], meta: { total: 1 } });
    await owner.get(`/api/orders/${order.id}`).expect(200);

    await stranger.get(`/api/orders/${order.id}`).expect(404);
    const strangerList = await stranger.get('/api/orders').expect(200);
    expect(strangerList.body).toMatchObject({ data: [], meta: { total: 0 } });
  });

  it('shows an admin who has each copy and when it is due', async () => {
    const admin = await signUp(app, 'admin@example.com', 'admin');
    const customer = await signUp(app, 'customer@example.com');
    const { id } = await addBook({ copies: [{ format: 'Paperback', count: 1 }] });
    await addToCart(customer, id);
    const order = orderOf(await customer.post('/api/orders').send(CHECKOUT).expect(201));

    const response = await admin.get(`/api/books/${id}/copies`).expect(200);
    expect(response.body).toMatchObject({
      data: [
        {
          barcode: order.items[0]?.barcodes[0],
          status: 'rented',
          borrower: { email: 'customer@example.com' },
          orderId: order.id,
          dueDate: order.dueDate,
        },
      ],
    });
  });
});
