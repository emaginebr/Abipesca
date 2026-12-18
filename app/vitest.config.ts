/**
 * Vitest for the ABIPESCA Conecta app (app/src). The PWA virtual module is replaced by a mock
 * (skill react-pwa, section 11).
 */
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify('1.2.3'),
  },
  resolve: {
    alias: [
      {
        find: 'virtual:pwa-register/react',
        replacement: fileURLToPath(new URL('./src/test/pwaRegisterMock.ts', import.meta.url)),
      },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    restoreMocks: true,
  },
});
