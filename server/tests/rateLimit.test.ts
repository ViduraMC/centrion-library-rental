import request from 'supertest';
import { expect, it, vi } from 'vitest';

it('blocks repeated login attempts', async () => {
  // The limit is read when the app is loaded, so it has to be lowered before the import.
  vi.stubEnv('AUTH_RATE_LIMIT_MAX', '2');
  const { createApp } = await import('../src/app.js');
  const app = createApp();
  const attempt = () =>
    request(app)
      .post('/api/auth/login')
      .send({ email: 'nimal@example.com', password: 'wrong-password' });

  await attempt().expect(401);
  await attempt().expect(401);
  const blocked = await attempt().expect(429);

  expect(blocked.body).toMatchObject({ success: false, error: { code: 'RATE_LIMITED' } });
  vi.unstubAllEnvs();
});
