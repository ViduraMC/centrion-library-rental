/**
 * Creates the admin account and the demo catalogue.
 * Running it again changes nothing. Use --reset to delete the catalogue, carts and
 * orders and start over.
 */
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { env, isExampleSecret, parseEnv } from '../src/config/env.js';
import { ROLES } from '../src/constants/index.js';
import { Book } from '../src/models/Book.js';
import { BookCopy } from '../src/models/BookCopy.js';
import { Cart } from '../src/models/Cart.js';
import { Order } from '../src/models/Order.js';
import { User } from '../src/models/User.js';
import { hashPassword } from '../src/services/auth.service.js';
import { createBook } from '../src/services/book.service.js';
import { deleteAllCovers } from '../src/services/cover.service.js';
import { registerSchema } from '../src/validation/auth.schemas.js';
import { SEED_BOOKS } from './books.js';

const RESET_FLAG = '--reset';

const adminEnvSchema = z
  .object({
    ADMIN_NAME: registerSchema.shape.name,
    ADMIN_EMAIL: registerSchema.shape.email,
    ADMIN_PASSWORD: registerSchema.shape.password.refine(
      (password) => env.NODE_ENV !== 'production' || !isExampleSecret(password),
      'must be changed from the example value in production',
    ),
  })
  .transform((admin) => ({
    name: admin.ADMIN_NAME,
    email: admin.ADMIN_EMAIL,
    password: admin.ADMIN_PASSWORD,
  }));

const seedAdmin = async (): Promise<void> => {
  const { name, email, password } = parseEnv(adminEnvSchema, process.env);
  if (await User.exists({ email })) {
    console.info('Admin account already exists');
    return;
  }
  await User.create({
    name,
    email,
    passwordHash: await hashPassword(password),
    role: ROLES.ADMIN,
  });
  console.info(`Admin account created for ${email}`);
};

const resetCatalogue = async (): Promise<void> => {
  // Carts and orders point at books and copies, so they have to go too.
  await Promise.all([
    Book.deleteMany(),
    BookCopy.deleteMany(),
    Cart.deleteMany(),
    Order.deleteMany(),
    deleteAllCovers(),
  ]);
  console.info('Existing catalogue, carts and orders deleted');
};

const seedCatalogue = async (): Promise<void> => {
  if (await Book.exists({})) {
    console.info(`Catalogue already has books. Run with ${RESET_FLAG} to replace them`);
    return;
  }

  const { RENTAL_FEE_MIN_CENTS: min, RENTAL_FEE_MAX_CENTS: max } = env;
  const invalid = SEED_BOOKS.find(({ rentalFeeCents: fee }) => fee < min || fee > max);
  if (invalid) {
    throw new Error(`The fee of "${invalid.title}" is outside the configured range ${min}-${max}`);
  }

  for (const { cover, ...book } of SEED_BOOKS) {
    const buffer = await readFile(new URL(`./covers/${cover}`, import.meta.url));
    await createBook(book, { buffer, originalname: cover });
  }
  console.info(
    `Created ${await Book.countDocuments()} books with ${await BookCopy.countDocuments()} copies`,
  );
};

const seed = async (): Promise<void> => {
  const shouldReset = process.argv.includes(RESET_FLAG);
  if (shouldReset && env.NODE_ENV === 'production') {
    throw new Error(`${RESET_FLAG} is not allowed in production`);
  }

  await connectDatabase(env.MONGO_URI);
  // Creates the collections and indexes first, because the book transaction relies on them.
  await Promise.all([User, Book, BookCopy, Cart, Order].map((model) => model.init()));
  await seedAdmin();
  if (shouldReset) await resetCatalogue();
  await seedCatalogue();
};

try {
  await seed();
} catch (error) {
  console.error('Seeding failed:', error);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
