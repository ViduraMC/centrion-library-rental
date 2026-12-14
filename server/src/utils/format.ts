import { env } from '../config/env.js';

const LOCALE = 'en-GB';
const CENTS_PER_UNIT = 100;

/** Example: LKR 250.00 */
export const formatMoney = (cents: number, currency: string): string =>
  new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
    minimumFractionDigits: 2,
  })
    .format(cents / CENTS_PER_UNIT)
    // Intl puts a non-breaking space after the currency code; plain text emails need a normal one.
    .replace(/\s/g, ' ');

/** Example: 27 December 2026, in the library's time zone. */
export const formatDate = (date: Date): string =>
  new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long', timeZone: env.APP_TIME_ZONE }).format(date);

const MS_PER_SECOND = 1_000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;

/** Midnight at the start of the given day, in the library's time zone. */
export const startOfDay = (date: Date): Date => {
  const parts = new Intl.DateTimeFormat(LOCALE, {
    timeStyle: 'medium',
    hourCycle: 'h23',
    timeZone: env.APP_TIME_ZONE,
  }).formatToParts(date);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  const minutes = read('hour') * MINUTES_PER_HOUR + read('minute');
  const elapsedMs = (minutes * SECONDS_PER_MINUTE + read('second')) * MS_PER_SECOND;
  return new Date(date.getTime() - elapsedMs - date.getUTCMilliseconds());
};

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (character) => HTML_ENTITIES[character] ?? character);
