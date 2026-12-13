import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, import.meta.dirname);
  const apiTarget = env.VITE_PROXY_TARGET;
  if (command === 'serve' && !apiTarget)
    throw new Error('VITE_PROXY_TARGET is missing. Copy client/.env.example to .env');

  return {
    plugins: [react()],
    server: { port: 5173, strictPort: true, proxy: { '/api': { target: apiTarget } } },
  };
});
