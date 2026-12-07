import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';

// BASE_PATH lets the same build work locally ("/") and on GitHub Pages ("/<repo-name>/").
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    base: env.BASE_PATH || '/',
    server: { port: 5173 },
    build: {
      rollupOptions: {
        input: {
          invite: resolve(import.meta.dirname, 'index.html'),
          host: resolve(import.meta.dirname, 'host.html'),
        },
      },
    },
    test: {
      include: ['tests/**/*.test.ts'],
    },
  };
});
