const LOCALE = 'en-GB';
const CENTS_PER_UNIT = 100;

export const formatMoney = (cents: number, currency: string): string =>
  new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
    minimumFractionDigits: 2,
  }).format(cents / CENTS_PER_UNIT);

export const formatDate = (isoDate: string): string =>
  new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long' }).format(new Date(isoDate));
