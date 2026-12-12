import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteGeminiProxy } from './plugins/viteGeminiProxy.js';
import { viteFlightProxy } from './plugins/viteFlightProxy.js';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), viteGeminiProxy(), viteFlightProxy()],
  server: {
    port: 5173,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.js'],
    include: ['tests/**/*.test.{js,jsx}'],
    css: false,
    restoreMocks: true,
  },
});
