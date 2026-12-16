import { execSync } from 'node:child_process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Relative base so the build works at any sub-path (e.g. GitHub Pages /repo-name/).
/** "16/12/2026 · a8d21e2": build date (Brasília) and commit, so a phone can tell which version it runs. */
function appVersion(): string {
  const date = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
  try {
    return `${date} · ${execSync('git rev-parse --short HEAD').toString().trim()}`
  } catch {
    return date
  }
}

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(appVersion()) },
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // 'prompt' (not autoUpdate): a new version never reloads the page in the middle of a set.
      registerType: 'prompt',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'icon.svg'],
      manifest: {
        name: 'Treino — Hipertrofia',
        short_name: 'Treino',
        description: 'Programar, executar e acompanhar treinos de hipertrofia, 100% offline.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0a0d14',
        theme_color: '#0a0d14',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        navigateFallback: 'index.html',
        // Take control on the very first visit, so lazy screens work offline without a reload.
        // (Updates still wait for the user: no skipWaiting.)
        clientsClaim: true,
      },
    }),
  ],
})
