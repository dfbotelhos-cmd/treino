// Test stand-in for 'virtual:pwa-register/react' (the PWA plugin is not loaded in Vitest).
export function useRegisterSW() {
  const noop = () => {}
  return {
    needRefresh: [false, noop] as const,
    offlineReady: [false, noop] as const,
    updateServiceWorker: async () => {},
  }
}
