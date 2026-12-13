import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { parseServerEnv } from '../src/config/env.js';

const app = createApp();

describe('configuration', () => {
  it('fails fast and names every missing variable', () => {
    const incomplete = { ...process.env, MONGO_URI: undefined, JWT_SECRET: undefined };
    expect(() => parseServerEnv(incomplete)).toThrow(/MONGO_URI[\s\S]*JWT_SECRET/);
  });

  it('rejects the example JWT secret in production', () => {
    const source = {
      ...process.env,
      NODE_ENV: 'production',
      JWT_SECRET: 'change-me-to-a-long-random-string-of-characters',
    };
    expect(() => parseServerEnv(source)).toThrow(/JWT_SECRET/);
  });
});

describe('error responses', () => {
  it('uses the shared error shape for unknown routes', async () => {
    const response = await request(app).get('/api/unknown').expect(404);
    expect(response.body).toEqual({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Cannot GET /api/unknown' },
    });
  });

  it('answers 400 for malformed JSON', async () => {
    const response = await request(app)
      .post('/api/config')
      .set('Content-Type', 'application/json')
      .send('{"broken"')
      .expect(400);
    expect(response.body).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } });
  });
});
