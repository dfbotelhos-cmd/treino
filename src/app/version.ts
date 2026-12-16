/** "16/12/2026 · a8d21e2": when and from which commit this copy of the app was built. Shown in Ajustes. */
export const APP_VERSION: string = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev'

const SEEN_KEY = 'treino.appVersion'

/**
 * Whether this start is the first one after an update, so the app can say so (an update reloads in a
 * blink and otherwise looks like nothing happened). Saves the current version.
 * installedBefore: the app was already running on this phone (a service worker controlled the page),
 * so a missing record means "updated from a version that didn't keep one", not "first install".
 */
export function takeUpdateNotice(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  current: string,
  installedBefore: boolean,
): boolean {
  try {
    const previous = storage.getItem(SEEN_KEY)
    storage.setItem(SEEN_KEY, current)
    return previous === null ? installedBefore : previous !== current
  } catch {
    return false
  }
}
