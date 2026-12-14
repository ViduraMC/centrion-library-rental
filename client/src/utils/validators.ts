import type { AppConfig, FieldLimits } from '../api/types';
import { formatMoney, parseMoney } from './format';

/** The same rules as on the server, with messages that say what to do. */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_SEPARATORS = /[\s().-]/g;

export const checkText = (value: string, what: string, maxLength: number): string | undefined => {
  const { length } = value.trim();
  if (length === 0) return `Enter ${what}`;
  return length > maxLength ? `Use at most ${maxLength} characters` : undefined;
};

export const checkEmail = (value: string): string | undefined => {
  if (!value.trim()) return 'Enter your email address';
  return EMAIL_PATTERN.test(value.trim())
    ? undefined
    : 'Enter a full email address, like name@example.com';
};

export const checkNewPassword = (value: string, limits: FieldLimits): string | undefined => {
  if (!value) return 'Choose a password';
  if (value.length < limits.PASSWORD_MIN) return `Use at least ${limits.PASSWORD_MIN} characters`;
  return new TextEncoder().encode(value).length > limits.PASSWORD_MAX_BYTES
    ? 'This password is too long'
    : undefined;
};

export const checkPhone = (value: string, limits: FieldLimits): string | undefined => {
  if (!value.trim()) return 'Enter a phone number';
  const { PHONE_DIGITS_MIN: min, PHONE_DIGITS_MAX: max } = limits;
  return new RegExp(`^\\+?\\d{${min},${max}}$`).test(value.replace(PHONE_SEPARATORS, ''))
    ? undefined
    : 'Enter a valid phone number, like 077 123 4567';
};

export const checkRentalFee = (value: string, config: AppConfig): string | undefined => {
  const { rentalFeeMinCents: min, rentalFeeMaxCents: max, currency } = config;
  const cents = parseMoney(value);
  if (cents === null) return 'Enter an amount, like 250 or 249.50';
  return cents < min || cents > max
    ? `Use a fee from ${formatMoney(min, currency)} to ${formatMoney(max, currency)}`
    : undefined;
};
