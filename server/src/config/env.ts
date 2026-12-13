import { existsSync } from 'node:fs';
import { z } from 'zod';

const ENV_FILE = new URL('../../.env', import.meta.url);
const PLACEHOLDER_PREFIX = 'change-me';

/** True when a secret still has its value from .env.example. */
export const isExampleSecret = (secret: string): boolean => secret.startsWith(PLACEHOLDER_PREFIX);

const positiveInt = z.coerce.number().int().positive();
const requiredString = z.string().trim().min(1);

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']),
    PORT: positiveInt.max(65_535),
    CLIENT_URL: z.url(),
    CORS_ORIGIN: z.url(),
    APP_TIME_ZONE: requiredString.refine((zone) => {
      try {
        return Boolean(new Intl.DateTimeFormat('en', { timeZone: zone }));
      } catch {
        return false;
      }
    }, 'must be a valid IANA time zone'),

    MONGO_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, 'must be a MongoDB connection string'),

    JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
    JWT_EXPIRES_IN_HOURS: positiveInt,
    BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15),
    AUTH_RATE_LIMIT_WINDOW_MINUTES: positiveInt,
    AUTH_RATE_LIMIT_MAX: positiveInt,

    DEFAULT_PAGE_SIZE: positiveInt,
    MAX_PAGE_SIZE: positiveInt,
    MAX_COVER_SIZE_KB: positiveInt,

    CURRENCY: z.string().regex(/^[A-Z]{3}$/, 'must be an ISO 4217 code'),
    RENTAL_FEE_MIN_CENTS: positiveInt,
    RENTAL_FEE_MAX_CENTS: positiveInt,
    RENTAL_DAYS: positiveInt,
    MAX_CART_LINES: positiveInt,
    MAX_QUANTITY_PER_LINE: positiveInt,

    SMTP_HOST: requiredString,
    SMTP_PORT: positiveInt.max(65_535),
    SMTP_SECURE: z.stringbool(),
    SMTP_USER: requiredString,
    SMTP_PASS: requiredString,
    MAIL_FROM: requiredString,
  })
  .refine((env) => env.DEFAULT_PAGE_SIZE <= env.MAX_PAGE_SIZE, {
    path: ['DEFAULT_PAGE_SIZE'],
    message: 'must not exceed MAX_PAGE_SIZE',
  })
  .refine((env) => env.RENTAL_FEE_MIN_CENTS <= env.RENTAL_FEE_MAX_CENTS, {
    path: ['RENTAL_FEE_MIN_CENTS'],
    message: 'must not exceed RENTAL_FEE_MAX_CENTS',
  })
  .refine((env) => env.NODE_ENV !== 'production' || !isExampleSecret(env.JWT_SECRET), {
    path: ['JWT_SECRET'],
    message: 'must be changed from the example value in production',
  });

export type Env = z.infer<typeof envSchema>;

/** Validates environment variables and throws one readable error listing every problem. */
export const parseEnv = <Schema extends z.ZodType>(
  schema: Schema,
  source: NodeJS.ProcessEnv,
): z.infer<Schema> => {
  const result = schema.safeParse(source);
  if (result.success) return result.data;

  const problems = result.error.issues.map(
    (issue) => `  - ${issue.path.join('.')}: ${issue.message}`,
  );
  throw new Error(`Invalid environment configuration:\n${problems.join('\n')}`);
};

export const parseServerEnv = (source: NodeJS.ProcessEnv): Env => parseEnv(envSchema, source);

// Variables that are already set (for example by the host or the tests) win over the file.
if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

export const env = parseServerEnv(process.env);
