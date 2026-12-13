import type { Express } from 'express';
import request from 'supertest';
import type { Role } from '../../src/constants/index.js';
import { User } from '../../src/models/User.js';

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
