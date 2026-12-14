import { describe, expect, it } from 'vitest';
import type { AppConfig, FieldLimits } from '../src/api/types';
import { parseMoney } from '../src/utils/format';
import {
  checkEmail,
  checkNewPassword,
  checkPhone,
  checkRentalFee,
  checkText,
} from '../src/utils/validators';

const limits = {
  PASSWORD_MIN: 8,
  PASSWORD_MAX_BYTES: 72,
  PHONE_DIGITS_MIN: 9,
  PHONE_DIGITS_MAX: 15,
} as FieldLimits;
const config = {
  currency: 'LKR',
  rentalFeeMinCents: 25_000,
  rentalFeeMaxCents: 40_000,
} as AppConfig;

describe('form rules', () => {
  it('does not accept spaces as text', () => {
    expect(checkText('   ', 'the title', 10)).toBe('Enter the title');
    expect(checkText('Maus', 'the title', 10)).toBeUndefined();
    expect(checkText('a'.repeat(11), 'the title', 10)).toBe('Use at most 10 characters');
  });

  it.each(['nimal', 'nimal@', 'nimal@site', 'two words@site.com'])('rejects email %s', (email) => {
    expect(checkEmail(email)).toBeDefined();
  });

  it('measures the longest password in bytes, as bcrypt does', () => {
    expect(checkNewPassword('short', limits)).toBe('Use at least 8 characters');
    expect(checkNewPassword('a'.repeat(72), limits)).toBeUndefined();
    expect(checkNewPassword('ශ'.repeat(25), limits)).toBe('This password is too long');
  });

  it.each(['077 123 4567', '+94 77-123-4567', '(011) 234.5678'])('accepts phone %s', (phone) => {
    expect(checkPhone(phone, limits)).toBeUndefined();
  });

  it.each(['12', '077 123 456a', '1234567890123456'])('rejects phone %s', (phone) => {
    expect(checkPhone(phone, limits)).toBeDefined();
  });

  it('keeps the fee inside the configured range', () => {
    expect(checkRentalFee('249.99', config)).toBeDefined();
    expect(checkRentalFee('250', config)).toBeUndefined();
    expect(checkRentalFee('400.00', config)).toBeUndefined();
    expect(checkRentalFee('400.01', config)).toBeDefined();
  });

  it('reads amounts as whole cents', () => {
    expect(parseMoney(' 275.50 ')).toBe(27_550);
    expect(parseMoney('290.29')).toBe(29_029);
    expect(parseMoney('1e3')).toBeNull();
    expect(parseMoney('-5')).toBeNull();
    expect(parseMoney('')).toBeNull();
  });
});
