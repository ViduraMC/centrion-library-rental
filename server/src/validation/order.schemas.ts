import { z } from 'zod';
import { FIELD_LIMITS } from '../constants/index.js';

const PHONE_SEPARATORS = /[\s().-]/g;
const PHONE_PATTERN = new RegExp(
  `^\\+?\\d{${FIELD_LIMITS.PHONE_DIGITS_MIN},${FIELD_LIMITS.PHONE_DIGITS_MAX}}$`,
);

export const checkoutSchema = z.strictObject({
  // Stored without separators: "077 123-4567" becomes "0771234567".
  contactPhone: z
    .string()
    .transform((phone) => phone.replace(PHONE_SEPARATORS, ''))
    .pipe(z.string().regex(PHONE_PATTERN, 'must be a valid phone number')),
  hasAcceptedTerms: z.literal(true, 'must be accepted'),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;
