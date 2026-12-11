import type { Session } from '../types/domain'
import { addDays, isoDateOf, parseIsoDate, toIsoDate } from './dates'

/** Local dates (YYYY-MM-DD) with at least one finished workout. */
export function trainedDays(sessions: readonly Session[]): Set<string> {
  return new Set(sessions.filter((s) => s.status === 'finished').map((s) => isoDateOf(s.startedAt)))
}

export interface Streaks {
  /** Workouts in a row up to today. */
  current: number
  best: number
}

/**
 * Streak = workouts in a row without missing a planned training day.
 * Planned rest days (week plan) and today (there is still time) never break it;
 * a workout on a rest day still counts.
 */
export function streaks(args: { trained: ReadonlySet<string>; restWeekdays: ReadonlySet<number>; today: Date }): Streaks {
  const first = [...args.trained].sort()[0]
  if (!first) return { current: 0, best: 0 }
  const todayIso = toIsoDate(args.today)
  let run = 0
  let best = 0
  for (let day = first; day <= todayIso; day = addDays(day, 1)) {
    if (args.trained.has(day)) {
      run += 1
      best = Math.max(best, run)
    } else if (day !== todayIso && !args.restWeekdays.has(parseIsoDate(day).getDay())) {
      run = 0
    }
  }
  return { current: run, best }
}

/** Workouts (days trained) in a calendar month; month is 0-based like Date. */
export function trainedInMonth(trained: ReadonlySet<string>, year: number, month: number): number {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`
  return [...trained].filter((d) => d.startsWith(prefix)).length
}
