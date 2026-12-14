import { request } from './client';
import type { AppConfig, Book, Cart, CartItemInput, Order, Page, User } from './types';

interface Success<Data> {
  data: Data;
}

const requestData = async <Data>(
  path: string,
  options?: { method?: string; body?: unknown },
): Promise<Data> => (await request<Success<Data>>(path, options)).data;

export const getConfig = () => requestData<AppConfig>('/config');

export const getMe = () => requestData<User>('/auth/me');
export const register = (body: { name: string; email: string; password: string }) =>
  requestData<User>('/auth/register', { method: 'POST', body });
export const login = (body: { email: string; password: string }) =>
  requestData<User>('/auth/login', { method: 'POST', body });
export const logout = () => request<undefined>('/auth/logout', { method: 'POST' });

export const listBooks = (query: URLSearchParams) =>
  request<Page<Book>>(`/books?${query.toString()}`);
export const getBook = (id: string) => requestData<Book>(`/books/${id}`);
export const getCoverUrl = (coverImageId: string) =>
  `${import.meta.env.VITE_API_URL}/covers/${coverImageId}`;

export const getCart = () => requestData<Cart>('/cart');
export const addCartItem = (body: CartItemInput) =>
  requestData<Cart>('/cart/items', { method: 'POST', body });
export const updateCartItem = (id: string, quantity: number) =>
  requestData<Cart>(`/cart/items/${id}`, { method: 'PATCH', body: { quantity } });
export const removeCartItem = (id: string) =>
  requestData<Cart>(`/cart/items/${id}`, { method: 'DELETE' });
export const mergeCart = (items: CartItemInput[]) =>
  requestData<{ cart: Cart; isAdjusted: boolean }>('/cart/merge', {
    method: 'POST',
    body: { items },
  });

export const checkout = (body: { contactPhone: string; hasAcceptedTerms: boolean }) =>
  requestData<Order>('/orders', { method: 'POST', body });
export const listOrders = (page: number) => request<Page<Order>>(`/orders?page=${page}`);
export const getOrder = (id: string) => requestData<Order>(`/orders/${id}`);
