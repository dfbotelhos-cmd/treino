/*
 * Deload: every N weeks of training (N configurable, 6 by default), one lighter week with half the sets.
 * Weeks start on Monday (local time). Dates are stored as YYYY-MM-DD of that Monday.
 */
import { addDays, weekStartIso, weeksBetween } from './dates'

const addWeeks = (mondayIso: string, weeks: number) => addDays(mondayIso, weeks * 7)

export type DeloadState = 'none' | 'due' | 'active'

export interface DeloadStatus {
  state: DeloadState
  /** Week of the current training cycle (1 = first week after the last deload). 0 = nothing trained yet. */
  week: number
  everyWeeks: number
}

/**
 * - active: a deload was applied for this week;
 * - due: `everyWeeks` full weeks trained since the cycle began (first workout, or the week after the last deload);
 * - none: keep training.
 */
export function deloadStatus(args: {
  now: Date
  everyWeeks: number
  firstSessionAt?: number
  lastDeloadWeekStart?: string
}): DeloadStatus {
  const thisWeek = weekStartIso(args.now)
  const everyWeeks = args.everyWeeks
  if (args.lastDeloadWeekStart === thisWeek) return { state: 'active', week: 0, everyWeeks }

  const cycleStart = args.lastDeloadWeekStart
    ? addWeeks(args.lastDeloadWeekStart, 1)
    : args.firstSessionAt !== undefined
      ? weekStartIso(new Date(args.firstSessionAt))
      : undefined
  if (!cycleStart) return { state: 'none', week: 0, everyWeeks }

  const index = weeksBetween(cycleStart, thisWeek)
  if (index < 0) return { state: 'none', week: 0, everyWeeks }
  return { state: index >= everyWeeks ? 'due' : 'none', week: index + 1, everyWeeks }
}

/** Deload volume: half the sets, rounded up (3 → 2, 4 → 2, 1 → 1). */
export function deloadSets(sets: number): number {
  return Math.max(1, Math.ceil(sets / 2))
}
