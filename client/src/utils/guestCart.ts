import * as api from '../api';
import { ApiError } from '../api/client';
import type { AppConfig, Cart, CartItemInput, CartLine } from '../api/types';

/** The cart of a visitor who is not logged in. It lives in this browser until they log in. */
const STORAGE_KEY = 'guestCart';

const isCartItem = (value: unknown): value is CartItemInput => {
  if (typeof value !== 'object' || value === null) return false;
  const { bookId, format, quantity } = value as Record<string, unknown>;
  return typeof bookId === 'string' && typeof format === 'string' && Number.isInteger(quantity);
};

export const readGuestItems = (): CartItemInput[] => {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter(isCartItem) : [];
  } catch {
    return [];
  }
};

const saveGuestItems = (items: CartItemInput[]): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
};

export const clearGuestItems = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};

const lineId = ({ bookId, format }: CartItemInput): string => `${bookId}:${format}`;

/** Looks up the current title, fee and stock. Books that no longer exist are left out. */
export const loadGuestCart = async (): Promise<Cart> => {
  const lines = await Promise.all(
    readGuestItems().map(async (item): Promise<CartLine | null> => {
      try {
        const book = await api.getBook(item.bookId);
        const stock = book.formats.find(({ format }) => format === item.format);
        return {
          ...item,
          id: lineId(item),
          title: book.title,
          author: book.author,
          coverImageId: book.coverImageId,
          availableCopies: stock?.availableCopies ?? 0,
          rentalFeeCents: book.rentalFeeCents,
          lineTotalCents: book.rentalFeeCents * item.quantity,
        };
      } catch (error) {
        if (error instanceof ApiError && error.code === 'NOT_FOUND') return null;
        throw error;
      }
    }),
  );
  const items = lines.filter((line) => line !== null);
  return { items, totalFeeCents: items.reduce((sum, line) => sum + line.lineTotalCents, 0) };
};

export const addGuestItem = async (item: CartItemInput, config: AppConfig): Promise<Cart> => {
  const book = await api.getBook(item.bookId);
  const available = book.formats.find(({ format }) => format === item.format)?.availableCopies ?? 0;

  const items = readGuestItems();
  const existing = items.find((other) => lineId(other) === lineId(item));
  const quantity = (existing?.quantity ?? 0) + item.quantity;
  if (quantity > available)
    throw new Error(`Only ${available} ${item.format} copies are available`);
  if (quantity > config.maxQuantityPerLine) {
    throw new Error(`You can rent at most ${config.maxQuantityPerLine} copies of one format`);
  }
  if (!existing && items.length >= config.maxCartLines) {
    throw new Error(`A cart can hold at most ${config.maxCartLines} different items`);
  }

  saveGuestItems(
    existing
      ? items.map((other) => (other === existing ? { ...other, quantity } : other))
      : [...items, item],
  );
  return loadGuestCart();
};

export const updateGuestItem = (id: string, quantity: number): Promise<Cart> => {
  saveGuestItems(
    readGuestItems().map((item) => (lineId(item) === id ? { ...item, quantity } : item)),
  );
  return loadGuestCart();
};

export const removeGuestItem = (id: string): Promise<Cart> => {
  saveGuestItems(readGuestItems().filter((item) => lineId(item) !== id));
  return loadGuestCart();
};
