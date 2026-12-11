/*
 * Calendar dates in local time. Stored as YYYY-MM-DD; weeks start on Monday.
 */

const DAY_MS = 86_400_000
const WEEK_MS = 7 * DAY_MS

export function toIsoDate(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

/** Local midnight of a YYYY-MM-DD date. */
export function parseIsoDate(iso: string): Date {
  const [y = 1970, m = 1, d = 1] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Local date (YYYY-MM-DD) of a timestamp. */
export function isoDateOf(timestamp: number): string {
  return toIsoDate(new Date(timestamp))
}

export function addDays(iso: string, days: number): string {
  const d = parseIsoDate(iso)
  d.setDate(d.getDate() + days)
  return toIsoDate(d)
}

/** Whole days from one date to another (rounded: daylight-saving days are 23 or 25 h). */
export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((parseIsoDate(toIso).getTime() - parseIsoDate(fromIso).getTime()) / DAY_MS)
}

/** Local midnight of the Monday of the week that contains `date`. */
export function mondayOf(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const sinceMonday = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - sinceMonday)
  return d
}

export function weekStartIso(date: Date): string {
  return toIsoDate(mondayOf(date))
}

/** Whole weeks from one Monday to another. */
export function weeksBetween(fromMondayIso: string, toMondayIso: string): number {
  return Math.round((parseIsoDate(toMondayIso).getTime() - parseIsoDate(fromMondayIso).getTime()) / WEEK_MS)
}
