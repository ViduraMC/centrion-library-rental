import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { PASSWORD, signUp } from './helpers/auth.js';

const app = createApp();
const user = { name: 'Nimal Perera', email: 'nimal@example.com', password: PASSWORD };

describe('POST /api/auth/register', () => {
  it('creates a customer, hashes the password and sets a safe cookie', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...user, email: ' Nimal@Example.com ' })
      .expect(201);

    expect(response.body).toEqual({
      success: true,
      data: {
        id: expect.any(String) as string,
        name: user.name,
        email: user.email,
        role: 'customer',
      },
    });
    expect(response.headers['set-cookie']?.[0]).toMatch(/^token=.+HttpOnly; SameSite=Strict/);

    const saved = await User.findOne({ email: user.email }).select('+passwordHash');
    expect(saved?.passwordHash).toMatch(/^\$2b\$/);
  });

  it('rejects an email that is already registered', async () => {
    await signUp(app);
    const response = await request(app).post('/api/auth/register').send(user).expect(409);
    expect(response.body).toMatchObject({ error: { code: 'EMAIL_TAKEN' } });
  });

  it('rejects invalid input and attempts to choose a role', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: '', email: 'nope', password: 'short', role: 'admin' })
      .expect(400);
    expect(response.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
    expect(await User.countDocuments()).toBe(0);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with the right password', async () => {
    await signUp(app);
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: user.email, password: PASSWORD }).expect(200);
    await agent.get('/api/auth/me').expect(200);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await signUp(app);
    const attempt = (email: string) =>
      request(app).post('/api/auth/login').send({ email, password: 'wrong-password' }).expect(401);

    const wrongPassword = await attempt(user.email);
    const unknownEmail = await attempt('nobody@example.com');
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });
});

describe('protected routes', () => {
  it('rejects requests without a valid token', async () => {
    await request(app).get('/api/auth/me').expect(401);

    const forged = jwt.sign({}, 'some-other-secret', { subject: '64b000000000000000000000' });
    await request(app).get('/api/auth/me').set('Cookie', `token=${forged}`).expect(401);
  });

  it('rejects an expired token', async () => {
    await signUp(app);
    const { _id } = await User.findOne().orFail();
    const expired = jwt.sign({}, env.JWT_SECRET, { subject: _id.toString(), expiresIn: -1 });
    await request(app).get('/api/auth/me').set('Cookie', `token=${expired}`).expect(401);
  });

  it('ends the session on logout', async () => {
    const agent = await signUp(app);
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });
});
