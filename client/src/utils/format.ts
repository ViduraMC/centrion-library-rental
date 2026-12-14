import type { Order } from '../api/types';

const LOCALE = 'en-GB';
const CENTS_PER_UNIT = 100;
const MS_PER_DAY = 86_400_000;
const REFERENCE_LENGTH = 8;

export const formatMoney = (cents: number, currency: string): string =>
  new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
    minimumFractionDigits: 2,
  }).format(cents / CENTS_PER_UNIT);

/** Reads an amount such as "250" or "249.50" as cents. Returns null for anything else. */
export const parseMoney = (text: string): number | null =>
  /^\d+(\.\d{1,2})?$/.test(text.trim()) ? Math.round(Number(text) * CENTS_PER_UNIT) : null;

export const toMoneyInput = (cents: number): string => (cents / CENTS_PER_UNIT).toFixed(2);

export const formatDate = (date: string | Date): string =>
  new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long' }).format(new Date(date));

/** For tables, where space is short: "14 Dec 2026". */
export const formatShortDate = (date: string | Date): string =>
  new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium' }).format(new Date(date));

/** "1 copy", "3 copies" */
export const pluralize = (count: number, singular: string, plural = `${singular}s`): string =>
  `${count} ${count === 1 ? singular : plural}`;

/** The end of a long order id, which is enough to tell rentals apart in a list. */
export const shortReference = (orderId: string): string =>
  `#${orderId.slice(-REFERENCE_LENGTH).toUpperCase()}`;

export const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

const toMidnight = (date: string | Date): number => new Date(date).setHours(0, 0, 0, 0);

/** Says how long a rental still runs, for example "Due in 3 days". */
export const describeDueDate = ({ status, dueDate }: Pick<Order, 'status' | 'dueDate'>): string => {
  if (status === 'returned') return 'All copies returned';
  const days = Math.round((toMidnight(dueDate) - toMidnight(new Date())) / MS_PER_DAY);
  if (days < 0) return `${pluralize(-days, 'day')} overdue`;
  if (days === 0) return 'Due today';
  return days === 1 ? 'Due tomorrow' : `Due in ${days} days`;
};
