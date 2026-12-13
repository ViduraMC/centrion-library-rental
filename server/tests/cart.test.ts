import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import type { CartView } from '../src/services/cart.service.js';
import { signUp } from './helpers/auth.js';
import { addBook } from './helpers/books.js';

const app = createApp();

const cartOf = (response: { body: unknown }) => (response.body as { data: CartView }).data;

describe('cart', () => {
  it('requires a login', async () => {
    await request(app).get('/api/cart').expect(401);
  });

  it('adds, updates and removes items, and totals the fee of each book', async () => {
    const agent = await signUp(app);
    const cheap = await addBook({ title: 'Cheap', rentalFeeCents: 25_000 });
    const valuable = await addBook({ title: 'Valuable', rentalFeeCents: 40_000 });

    const add = (bookId: string) =>
      agent.post('/api/cart/items').send({ bookId, format: 'Paperback', quantity: 1 }).expect(200);
    await add(cheap.id);
    await add(valuable.id);
    const merged = cartOf(await add(cheap.id));
    expect(merged.items.map(({ title, quantity }) => [title, quantity])).toEqual([
      ['Cheap', 2],
      ['Valuable', 1],
    ]);
    expect(merged.totalFeeCents).toBe(90_000);

    const [first] = merged.items;
    const updated = await agent
      .patch(`/api/cart/items/${first?.id}`)
      .send({ quantity: 1 })
      .expect(200);
    expect(cartOf(updated).totalFeeCents).toBe(65_000);

    await agent.delete(`/api/cart/items/${first?.id}`).expect(200);
    expect(cartOf(await agent.get('/api/cart').expect(200)).items).toMatchObject([
      { title: 'Valuable', quantity: 1 },
    ]);
  });

  it('keeps the formats of one book apart', async () => {
    const agent = await signUp(app);
    const { id: bookId } = await addBook({
      copies: [
        { format: 'Paperback', count: 1 },
        { format: 'Hardcover', count: 1 },
      ],
    });
    await agent.post('/api/cart/items').send({ bookId, format: 'Paperback', quantity: 1 });
    const response = await agent
      .post('/api/cart/items')
      .send({ bookId, format: 'Hardcover', quantity: 1 });
    expect(cartOf(response).items).toHaveLength(2);
  });

  it('rejects more copies than are available, and formats the book does not have', async () => {
    const agent = await signUp(app);
    const { id: bookId } = await addBook();
    const add = (format: string, quantity: number) =>
      agent.post('/api/cart/items').send({ bookId, format, quantity });

    const response = await add('Paperback', 3).expect(409);
    expect(response.body).toMatchObject({
      error: { code: 'INSUFFICIENT_STOCK', details: { availableCopies: 2 } },
    });
    await add('E-Book', 1).expect(404);
    await add('Paperback', 0).expect(400);
  });

  it('does not let one user touch the items of another', async () => {
    const owner = await signUp(app, 'owner@example.com');
    const stranger = await signUp(app, 'stranger@example.com');
    const { id: bookId } = await addBook();
    const response = await owner
      .post('/api/cart/items')
      .send({ bookId, format: 'Paperback', quantity: 1 });
    const itemId = cartOf(response).items[0]?.id;

    await stranger.delete(`/api/cart/items/${itemId}`).expect(404);
    await stranger.patch(`/api/cart/items/${itemId}`).send({ quantity: 2 }).expect(404);
  });
});

describe('POST /api/cart/merge', () => {
  it('adds the guest items to the saved cart', async () => {
    const agent = await signUp(app);
    const saved = await addBook({ title: 'Saved', copies: [{ format: 'Paperback', count: 5 }] });
    const guest = await addBook({ title: 'Guest' });
    await agent
      .post('/api/cart/items')
      .send({ bookId: saved.id, format: 'Paperback', quantity: 1 });

    const response = await agent
      .post('/api/cart/merge')
      .send({
        items: [
          { bookId: saved.id, format: 'Paperback', quantity: 2 },
          { bookId: guest.id, format: 'Paperback', quantity: 1 },
        ],
      })
      .expect(200);

    expect(response.body).toMatchObject({
      data: {
        isAdjusted: false,
        cart: {
          items: [
            { title: 'Saved', quantity: 3 },
            { title: 'Guest', quantity: 1 },
          ],
        },
      },
    });
  });

  it('lowers quantities to the available copies and skips unknown books', async () => {
    const agent = await signUp(app);
    const { id: bookId } = await addBook();
    const response = await agent
      .post('/api/cart/merge')
      .send({
        items: [
          { bookId, format: 'Paperback', quantity: 5 },
          { bookId: '64b000000000000000000000', format: 'Paperback', quantity: 1 },
        ],
      })
      .expect(200);

    expect(response.body).toMatchObject({ data: { isAdjusted: true } });
    const { cart } = (response.body as { data: { cart: CartView } }).data;
    expect(cart.items.map(({ quantity }) => quantity)).toEqual([2]);
  });
});
