export interface AppConfig {
  categories: string[];
  formats: string[];
  currency: string;
  rentalDays: number;
  maxQuantityPerLine: number;
  maxCartLines: number;
  rentalFeeMinCents: number;
  rentalFeeMaxCents: number;
  maxCoverSizeKb: number;
  fieldLimits: FieldLimits;
}

/** The limits the server checks, so that forms can explain a problem before sending. */
export interface FieldLimits {
  NAME_MAX: number;
  EMAIL_MAX: number;
  PASSWORD_MIN: number;
  PASSWORD_MAX_BYTES: number;
  TITLE_MAX: number;
  AUTHOR_MAX: number;
  DESCRIPTION_MAX: number;
  SEARCH_MAX: number;
  COPIES_PER_FORMAT_MAX: number;
  PHONE_DIGITS_MIN: number;
  PHONE_DIGITS_MAX: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
}

export interface FormatStock {
  format: string;
  totalCopies: number;
  availableCopies: number;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  description: string;
  category: string;
  rentalFeeCents: number;
  coverImageId: string;
  formats: FormatStock[];
  availableCopies: number;
}

export interface CartItemInput {
  bookId: string;
  format: string;
  quantity: number;
}

export interface CartLine extends CartItemInput {
  id: string;
  title: string;
  author: string;
  coverImageId: string;
  availableCopies: number;
  rentalFeeCents: number;
  lineTotalCents: number;
}

export interface Cart {
  items: CartLine[];
  totalFeeCents: number;
}

export interface OrderItem extends CartItemInput {
  title: string;
  author: string;
  rentalFeeCents: number;
  barcodes: string[];
  /** The copies that have not been returned yet. */
  barcodesOut: string[];
}

export type RentalStatus = 'active' | 'overdue' | 'returned';

export interface Order {
  id: string;
  status: RentalStatus;
  contactPhone: string;
  items: OrderItem[];
  totalFeeCents: number;
  currency: string;
  orderDate: string;
  dueDate: string;
}

/** An order as the library staff see it. */
export interface Rental extends Order {
  customer: { id: string; name: string; email: string } | null;
}

export interface RentalSummary {
  books: number;
  copies: number;
  copiesOut: number;
  openRentals: number;
  overdueRentals: number;
}

export interface BookCopy {
  id: string;
  barcode: string;
  format: string;
  status: 'available' | 'rented';
  borrower: { id: string; name: string; email: string } | null;
  orderId: string | null;
  dueDate: string | null;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Page<Item> {
  data: Item[];
  meta: PageMeta;
}
