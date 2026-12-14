export const CATEGORIES = ['Fiction', 'Non-Fiction', 'Academic', 'Comics'] as const;
export type Category = (typeof CATEGORIES)[number];

export const FORMATS = ['Hardcover', 'Paperback', 'E-Book'] as const;
export type Format = (typeof FORMATS)[number];

export const AVAILABILITY = { ALL: 'all', AVAILABLE: 'available' } as const;

export const COPY_STATUS = { AVAILABLE: 'available', RENTED: 'rented' } as const;

/** Worked out from the copies that are still out and the due date, so it is never stored. */
export const RENTAL_STATUS = {
  ACTIVE: 'active',
  OVERDUE: 'overdue',
  RETURNED: 'returned',
} as const;
export type RentalStatus = (typeof RENTAL_STATUS)[keyof typeof RENTAL_STATUS];

export const ROLES = { CUSTOMER: 'customer', ADMIN: 'admin' } as const;
export type Role = (typeof ROLES)[keyof typeof ROLES];

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  EMAIL_TAKEN: 'EMAIL_TAKEN',
  INSUFFICIENT_STOCK: 'INSUFFICIENT_STOCK',
  CART_LIMIT: 'CART_LIMIT',
  EMPTY_CART: 'EMPTY_CART',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;
export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

/** Field lengths shared by the request schemas and the database models. */
export const FIELD_LIMITS = {
  NAME_MAX: 100,
  EMAIL_MAX: 254,
  PASSWORD_MIN: 8,
  // bcrypt ignores everything after 72 bytes, so longer passwords are rejected instead.
  PASSWORD_MAX_BYTES: 72,
  TITLE_MAX: 200,
  AUTHOR_MAX: 150,
  DESCRIPTION_MAX: 2_000,
  SEARCH_MAX: 100,
  PAGE_MAX: 10_000,
  COPIES_PER_FORMAT_MAX: 100,
  // Digits in a phone number. 15 is the international maximum (E.164).
  PHONE_DIGITS_MIN: 9,
  PHONE_DIGITS_MAX: 15,
} as const;
