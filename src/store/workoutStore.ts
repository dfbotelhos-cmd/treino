import { create } from 'zustand'
import { db } from '../db/db'
import { currentDeloadStatus } from '../db/hooks'
import { newId } from '../lib/ids'
import { createSession, finishSession } from '../lib/session'
import type { Session } from '../types/domain'

/**
 * In-memory mirror of the workout in progress.
 * Every change is written to IndexedDB right away, so closing the app never loses a set:
 * on reopen, load() picks the 'inProgress' session back up exactly where it was.
 */
interface WorkoutState {
  session: Session | null
  loaded: boolean
  load: () => Promise<void>
  start: (templateId: string) => Promise<void>
  update: (change: (session: Session) => Session) => void
  finish: () => Promise<string | undefined>
  discard: () => Promise<void>
}

export async function findActiveSession(): Promise<Session | undefined> {
  return db.sessions.where('status').equals('inProgress').first()
}

export const useWorkoutStore = create<WorkoutState>((set, get) => ({
  session: null,
  loaded: false,

  load: async () => {
    const session = (await findActiveSession()) ?? null
    set({ session, loaded: true })
  },

  start: async (templateId) => {
    const active = await findActiveSession()
    if (active) {
      set({ session: active, loaded: true })
      return
    }
    const template = await db.templates.get(templateId)
    if (!template) return
    const deload = (await currentDeloadStatus())?.state === 'active'
    const session = createSession(template, Date.now(), newId(), { deload })
    await db.sessions.add(session)
    set({ session, loaded: true })
  },

  update: (change) => {
    const current = get().session
    if (!current) return
    const next = change(current)
    if (next === current) return
    set({ session: next })
    void db.sessions.put(next)
  },

  finish: async () => {
    const current = get().session
    if (!current) return undefined
    const done = finishSession(current, Date.now())
    await db.sessions.put(done)
    set({ session: null })
    return done.id
  },

  discard: async () => {
    const current = get().session
    if (!current) return
    await db.sessions.delete(current.id)
    set({ session: null })
  },
}))
