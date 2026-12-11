/*
 * Deload: every N weeks of training (N configurable, 6 by default), one lighter week with half the sets.
 * Weeks start on Monday (local time). Dates are stored as YYYY-MM-DD of that Monday.
 */

const WEEK_MS = 7 * 86_400_000

/** Local midnight of the Monday of the week that contains `date`. */
export function mondayOf(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const sinceMonday = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - sinceMonday)
  return d
}

export function toIsoDate(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

export function parseIsoDate(iso: string): Date {
  const [y = 1970, m = 1, d = 1] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function weekStartIso(date: Date): string {
  return toIsoDate(mondayOf(date))
}

/** Whole weeks from one Monday to another (rounded: daylight-saving days are 23 or 25 h). */
export function weeksBetween(fromMondayIso: string, toMondayIso: string): number {
  return Math.round((parseIsoDate(toMondayIso).getTime() - parseIsoDate(fromMondayIso).getTime()) / WEEK_MS)
}

function addWeeks(mondayIso: string, weeks: number): string {
  const d = parseIsoDate(mondayIso)
  d.setDate(d.getDate() + weeks * 7)
  return toIsoDate(d)
}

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
