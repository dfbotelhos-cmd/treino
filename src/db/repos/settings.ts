import { db } from '../db'
import { weekStartIso } from '../../lib/deload'
import type { Settings } from '../../types/domain'

export async function updateSettings(patch: Partial<Omit<Settings, 'id'>>): Promise<void> {
  await db.settings.update('app', patch)
}

/** Makes this week a deload week (workouts started this week get half the sets). */
export async function applyDeload(now = new Date()): Promise<void> {
  const settings = await db.settings.get('app')
  if (!settings) return
  const thisWeek = weekStartIso(now)
  if (settings.lastDeloadWeekStart === thisWeek) return
  await db.settings.update('app', {
    previousDeloadWeekStart: settings.lastDeloadWeekStart,
    lastDeloadWeekStart: thisWeek,
  })
}

/** Undoes "apply deload" for this week (the cycle count goes back to where it was). */
export async function cancelDeload(now = new Date()): Promise<void> {
  const settings = await db.settings.get('app')
  if (!settings || settings.lastDeloadWeekStart !== weekStartIso(now)) return
  await db.settings.update('app', {
    lastDeloadWeekStart: settings.previousDeloadWeekStart,
    previousDeloadWeekStart: undefined,
  })
}
