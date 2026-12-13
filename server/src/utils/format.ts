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

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (character) => HTML_ENTITIES[character] ?? character);
