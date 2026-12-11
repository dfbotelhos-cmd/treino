import { liveQuery } from 'dexie'
import { create } from 'zustand'
import { AppDB } from '../db/db'
import { syncOnce, type RemoteStore, type SyncResult } from './sync'

export interface SyncStatus {
  state: 'off' | 'idle' | 'syncing' | 'offline' | 'error'
  lastSyncAt?: number
}
export const useSyncStatus = create<SyncStatus>(() => ({ state: 'off' }))

export interface SyncHandle {
  /** Runs a sync now (or waits for the one running). Rejects if the cloud can't be reached. */
  syncNow(): Promise<SyncResult>
  stop(): void
}

const DEBOUNCE_MS = 2000
const PERIOD_MS = 5 * 60_000

/**
 * Keeps one account's database in sync: when the app opens, when the internet comes back, when the app
 * returns to the screen, a moment after each local change, and every few minutes while open.
 */
export function startSync(tracked: AppDB, remote: RemoteStore): SyncHandle {
  // Cloud changes are applied through a second, untracked connection, so they aren't queued back.
  const raw = new AppDB(tracked.name)
  let running: Promise<SyncResult> | null = null
  let again = false
  let stopped = false
  let debounce: ReturnType<typeof setTimeout> | undefined

  const run = (): Promise<SyncResult> => {
    if (running) {
      again = true
      return running
    }
    useSyncStatus.setState({ state: 'syncing' })
    running = syncOnce(raw, remote)
      .then((result) => {
        useSyncStatus.setState({ state: 'idle', lastSyncAt: Date.now() })
        return result
      })
      .catch((error: unknown) => {
        useSyncStatus.setState({ state: navigator.onLine === false ? 'offline' : 'error' })
        throw error
      })
      .finally(() => {
        running = null
        if (again && !stopped) {
          again = false
          void run().catch(() => {})
        }
      })
    return running
  }
  const soon = () => {
    if (stopped) return
    if (navigator.onLine === false) {
      useSyncStatus.setState({ state: 'offline' })
      return
    }
    void run().catch(() => {})
  }

  const onVisible = () => document.visibilityState === 'visible' && soon()
  window.addEventListener('online', soon)
  document.addEventListener('visibilitychange', onVisible)
  const timer = setInterval(() => document.visibilityState === 'visible' && soon(), PERIOD_MS)
  const changes = liveQuery(() => tracked.outbox.count()).subscribe((pending) => {
    if (pending === 0) return
    clearTimeout(debounce)
    debounce = setTimeout(soon, DEBOUNCE_MS)
  })

  return {
    syncNow: () => (stopped ? Promise.reject(new Error('stopped')) : run()),
    stop() {
      stopped = true
      window.removeEventListener('online', soon)
      document.removeEventListener('visibilitychange', onVisible)
      clearInterval(timer)
      clearTimeout(debounce)
      changes.unsubscribe()
      raw.close()
      useSyncStatus.setState({ state: 'off', lastSyncAt: undefined })
    },
  }
}
