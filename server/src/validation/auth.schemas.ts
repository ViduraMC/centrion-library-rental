import { z } from 'zod';
import { FIELD_LIMITS } from '../constants/index.js';

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(FIELD_LIMITS.EMAIL_MAX)
  .pipe(z.email('must be a valid email address'));

export const registerSchema = z.strictObject({
  name: z.string().trim().normalize().min(1, 'is required').max(FIELD_LIMITS.NAME_MAX),
  email,
  password: z
    .string()
    .min(FIELD_LIMITS.PASSWORD_MIN, `must be at least ${FIELD_LIMITS.PASSWORD_MIN} characters`)
    .refine(
      (password) => Buffer.byteLength(password) <= FIELD_LIMITS.PASSWORD_MAX_BYTES,
      `must be at most ${FIELD_LIMITS.PASSWORD_MAX_BYTES} bytes`,
    ),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1, 'is required').max(FIELD_LIMITS.PASSWORD_MAX_BYTES),
});
export type LoginInput = z.infer<typeof loginSchema>;
