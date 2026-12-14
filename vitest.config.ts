import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Separate from vite.config.ts so tests don't load the PWA/Tailwind plugins.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      'virtual:pwa-register/react': fileURLToPath(new URL('./src/test/pwaRegisterMock.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // worker/: the help chat server (Cloudflare), tested here with its own pure functions.
    include: ['src/**/*.test.{ts,tsx}', 'worker/src/**/*.test.ts'],
    // Screen tests drive the whole app in jsdom; with every file in parallel they can pass 5 s.
    testTimeout: 15_000,
  },
})
