import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import type { Format } from '../src/constants/index.js';
import { Book } from '../src/models/Book.js';
import { BookCopy } from '../src/models/BookCopy.js';
import { signUp } from './helpers/auth.js';
import { addBook, PNG } from './helpers/books.js';

const app = createApp();

const searchTitles = async (query: Record<string, string | number>) => {
  const response = await request(app).get('/api/books').query(query).expect(200);
  return (response.body as { data: { title: string }[] }).data.map(({ title }) => title);
};

const rentOutAll = (bookId: string, format: Format) =>
  BookCopy.updateMany({ book: bookId, format }, { status: 'rented' });

describe('GET /api/books', () => {
  it('searches title, author and description, ignoring case', async () => {
    await addBook({ title: 'Alpha', author: 'One', description: 'Sea voyage' });
    await addBook({ title: 'Beta', author: 'Alphonse', description: 'Garden' });
    await addBook({ title: 'Gamma', author: 'Two', description: 'An alphabet of birds' });
    await addBook({ title: 'Delta', author: 'Three', description: 'Trains' });

    expect(await searchTitles({ search: 'ALPH' })).toEqual(['Alpha', 'Beta', 'Gamma']);
  });

  it('treats special characters in the search as plain text', async () => {
    await addBook({ title: 'C++ Basics' });
    await addBook({ title: 'Cooking' });

    expect(await searchTitles({ search: 'C++' })).toEqual(['C++ Basics']);
    expect(await searchTitles({ search: '.*' })).toEqual([]);
  });

  it('combines category, format, availability and search', async () => {
    const paperback = { copies: [{ format: 'Paperback' as const, count: 1 }] };
    await addBook({ title: 'Match', category: 'Comics', ...paperback });
    await addBook({ title: 'Match wrong category', category: 'Fiction', ...paperback });
    await addBook({
      title: 'Match wrong format',
      category: 'Comics',
      copies: [{ format: 'E-Book', count: 1 }],
    });
    await addBook({ title: 'Other', category: 'Comics', ...paperback });
    const rented = await addBook({ title: 'Match rented', category: 'Comics', ...paperback });
    await rentOutAll(rented.id, 'Paperback');

    const filters = { category: 'Comics', format: 'Paperback', search: 'match' };
    expect(await searchTitles({ ...filters, availability: 'available' })).toEqual(['Match']);
    expect(await searchTitles({ ...filters, availability: 'all' })).toEqual([
      'Match',
      'Match rented',
    ]);
  });

  it('checks format and availability on the same copy', async () => {
    const book = await addBook({
      copies: [
        { format: 'Hardcover', count: 1 },
        { format: 'Paperback', count: 1 },
      ],
    });
    await rentOutAll(book.id, 'Paperback');

    expect(await searchTitles({ availability: 'available' })).toHaveLength(1);
    expect(await searchTitles({ availability: 'available', format: 'Paperback' })).toEqual([]);
  });

  it('paginates without repeating books and reports the totals', async () => {
    for (let index = 1; index <= 5; index += 1) await addBook({ title: 'Same title' });

    const ids: string[] = [];
    for (const page of [1, 2, 3]) {
      const response = await request(app).get('/api/books').query({ page, limit: 2 }).expect(200);
      const body = response.body as { data: { id: string }[]; meta: unknown };
      ids.push(...body.data.map(({ id }) => id));
      expect(body.meta).toEqual({ page, limit: 2, total: 5, totalPages: 3 });
    }
    expect(new Set(ids).size).toBe(5);
  });

  it('lowers a limit above the maximum and rejects invalid values', async () => {
    const response = await request(app).get('/api/books').query({ limit: 5000 }).expect(200);
    expect(response.body).toMatchObject({ meta: { page: 1, limit: 20 } });

    for (const query of ['page=0', 'limit=abc', 'category=Cooking', 'search[$ne]=x', 'other=1']) {
      await request(app).get(`/api/books?${query}`).expect(400);
    }
  });
});

describe('GET /api/books/:id', () => {
  it('counts total and available copies per format from the copy records', async () => {
    const { id } = await addBook({
      copies: [
        { format: 'Paperback', count: 3 },
        { format: 'Hardcover', count: 1 },
      ],
    });
    await BookCopy.updateOne({ book: id, format: 'Paperback' }, { status: 'rented' });

    const response = await request(app).get(`/api/books/${id}`).expect(200);
    expect(response.body).toMatchObject({
      data: {
        title: 'Madol Doova',
        availableCopies: 3,
        formats: [
          { format: 'Hardcover', totalCopies: 1, availableCopies: 1 },
          { format: 'Paperback', totalCopies: 3, availableCopies: 2 },
        ],
      },
    });
  });

  it('answers 404 for an unknown book and 400 for a malformed id', async () => {
    await request(app).get('/api/books/64b000000000000000000000').expect(404);
    await request(app).get('/api/books/not-an-id').expect(400);
  });
});

describe('POST /api/books', () => {
  const fields = {
    title: 'Watchers',
    author: 'A. Writer',
    description: 'A new arrival.',
    category: 'Comics',
    rentalFeeCents: '30000',
    copies: JSON.stringify([{ format: 'Paperback', count: 2 }]),
  };

  it('lets an admin add a book whose cover is stored in and served from GridFS', async () => {
    const admin = await signUp(app, 'admin@example.com', 'admin');
    const created = await admin
      .post('/api/books')
      .field(fields)
      .attach('cover', PNG, 'cover.png')
      .expect(201);
    const { id, coverImageId } = (created.body as { data: { id: string; coverImageId: string } })
      .data;

    const cover = await request(app).get(`/api/covers/${coverImageId}`).expect(200);
    expect(cover.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(cover.body as Buffer, PNG)).toBe(0);

    const copies = await admin.get(`/api/books/${id}/copies`).expect(200);
    expect(copies.body).toMatchObject({
      data: [
        { barcode: expect.stringMatching(/^PB-/) as string, status: 'available', borrower: null },
        { barcode: expect.stringMatching(/^PB-/) as string, status: 'available', borrower: null },
      ],
    });
  });

  it('keeps guests and customers out', async () => {
    const customer = await signUp(app);
    const { id } = await addBook();
    await request(app).post('/api/books').field(fields).expect(401);
    await customer.post('/api/books').field(fields).expect(403);
    await customer.get(`/api/books/${id}/copies`).expect(403);
  });

  it('rejects a missing, fake or oversized cover and a fee outside the allowed range', async () => {
    const admin = await signUp(app, 'admin@example.com', 'admin');
    const post = () => admin.post('/api/books').field(fields);

    await post().expect(400);
    await post().attach('cover', Buffer.from('<script>'), 'cover.png').expect(400);
    await post()
      .attach('cover', Buffer.alloc(11 * 1024), 'cover.png')
      .expect(413);
    await admin
      .post('/api/books')
      .field({ ...fields, rentalFeeCents: '24999' })
      .attach('cover', PNG, 'cover.png')
      .expect(400);
    expect(await Book.countDocuments()).toBe(0);
  });
});
