export interface AppConfig {
  categories: string[];
  formats: string[];
  currency: string;
  rentalDays: number;
  maxQuantityPerLine: number;
  maxCartLines: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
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
}

export interface Order {
  id: string;
  items: OrderItem[];
  totalFeeCents: number;
  currency: string;
  orderDate: string;
  dueDate: string;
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
