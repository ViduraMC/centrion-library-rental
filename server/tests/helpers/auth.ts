import type { Express } from 'express';
import request from 'supertest';
import type { Format, Role } from '../../src/constants/index.js';
import { User } from '../../src/models/User.js';
import type { OrderView } from '../../src/services/order.service.js';

export const PASSWORD = 'correct-horse-battery';

/** Registers a user and returns an agent that keeps their login cookie. */
export const signUp = async (app: Express, email = 'nimal@example.com', role?: Role) => {
  const agent = request.agent(app);
  await agent
    .post('/api/auth/register')
    .send({ name: 'Nimal Perera', email, password: PASSWORD })
    .expect(201);
  if (role) await User.updateOne({ email }, { role });
  return agent;
};

export const CHECKOUT = { contactPhone: '077 123 4567', hasAcceptedTerms: true };

/** Puts copies of one book in the cart of a signed-in user. */
export const addToCart = (
  agent: Awaited<ReturnType<typeof signUp>>,
  bookId: string,
  quantity = 1,
  format: Format = 'Paperback',
) => agent.post('/api/cart/items').send({ bookId, format, quantity }).expect(200);

export const orderOf = (response: { body: unknown }) => (response.body as { data: OrderView }).data;
