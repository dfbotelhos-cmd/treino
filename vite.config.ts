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
      // autoUpdate: the new version takes over by itself (with 'prompt' it waited for a tap on the old
      // page, and phones stayed on old versions). The reload waits for a workout to end: UpdateBanner.
      registerType: 'autoUpdate',
      // Icon files are named after the logo (see pwa-assets.config.ts): a new logo needs new names.
      includeAssets: ['vortex-favicon.ico', 'vortex-apple-touch-icon-180x180.png', 'vortex-logo.svg'],
      manifest: {
        // Short name on the home screen: Android cuts names longer than about 12 letters.
        name: 'Vortex Progression',
        short_name: 'Vortex',
        description: 'Monte seu treino, anote cargas e repetições e veja sua evolução. Funciona sem internet.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0a0d14',
        theme_color: '#0a0d14',
        icons: [
          { src: 'vortex-icon-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'vortex-icon-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'vortex-icon-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'vortex-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        navigateFallback: 'index.html',
        // Take control on the very first visit (lazy screens work offline without a reload), and let a
        // new version activate as soon as it is downloaded, without waiting for the old page.
        clientsClaim: true,
        skipWaiting: true,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
