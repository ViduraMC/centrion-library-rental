import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts, which needs a .env file that the tests do not.
export default defineConfig({
  test: { include: ['tests/**/*.test.ts'] },
});
