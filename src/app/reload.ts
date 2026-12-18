import { create } from 'zustand'
import { findActiveSession } from '../store/workoutStore'

/** Swapped in tests (jsdom can't reload). */
export const page = { reload: () => window.location.reload() }

/** What the update banner shows. */
export const useUpdate = create<{ waiting: boolean; offlineReady: boolean }>(() => ({
  waiting: false,
  offlineReady: false,
}))

/** Reloads into the new version, unless a workout is in progress: never in the middle of a set. */
export async function reloadUnlessTraining(): Promise<'reloaded' | 'training'> {
  if (await findActiveSession()) return 'training'
  page.reload()
  return 'reloaded'
}

let retry: ReturnType<typeof setInterval> | undefined

/** A new version just took over: reload now, or as soon as the workout in progress ends. */
export async function onNewVersion(): Promise<void> {
  if ((await reloadUnlessTraining()) === 'reloaded') return
  useUpdate.setState({ waiting: true })
  retry ??= setInterval(() => void reloadUnlessTraining(), 30_000)
}
