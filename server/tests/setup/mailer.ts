import { afterEach, vi } from 'vitest';

// No test may send a real email.
vi.mock('../../src/config/mailer.js', () => ({
  mailer: { sendMail: vi.fn().mockResolvedValue({}) },
}));

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});
