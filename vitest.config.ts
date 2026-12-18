import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Separate from vite.config.ts so tests don't load the PWA/Tailwind plugins.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // worker/: the help chat server (Cloudflare), tested here with its own pure functions.
    include: ['src/**/*.test.{ts,tsx}', 'worker/src/**/*.test.ts'],
    // Screen tests drive the whole app in jsdom; with every file in parallel they can pass 5 s.
    testTimeout: 15_000,
  },
})
