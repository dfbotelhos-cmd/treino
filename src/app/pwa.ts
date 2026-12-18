import { registerSW } from 'virtual:pwa-register'
import { onNewVersion, useUpdate } from './reload'

/**
 * Registers the service worker once, at start, so updates work on every screen (the workout screen too).
 * A new version activates by itself (skipWaiting) and the page reloads into it: see onNewVersion.
 */
export function startUpdates(): void {
  if (!('serviceWorker' in navigator)) return
  registerSW({
    immediate: true,
    onNeedReload: () => void onNewVersion(),
    onOfflineReady: () => useUpdate.setState({ offlineReady: true }),
    onRegisteredSW(_url, registration) {
      if (!registration) return
      // A phone keeps the app open for days: look for a new version whenever it comes back to the front.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {})
      })
    },
  })
}
