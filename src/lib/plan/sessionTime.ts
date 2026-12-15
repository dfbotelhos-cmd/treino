/*
 * Time per workout in the first questions: four ranges of 15 min. The answer keeps the most minutes of
 * the range (45, 60, 75 or 90), so answers saved before the ranges still read the same.
 */

export const SESSION_MINUTES = [45, 60, 75, 90] as const

export interface SessionWindow {
  min: number
  max: number
}

/** 90 → 76–90, 75 → 61–75, 60 → 46–60; "até 45" fills from 31, the same 15-min range. */
export function sessionWindow(maxMinutes: number): SessionWindow {
  return { min: Math.max(1, maxMinutes - 14), max: maxMinutes }
}

/** "Até 45 min", "46–60 min", "61–75 min", "76–90 min". */
export function sessionTimeLabel(maxMinutes: number): string {
  if (maxMinutes <= SESSION_MINUTES[0]) return `Até ${maxMinutes} min`
  const { min, max } = sessionWindow(maxMinutes)
  return `${min}–${max} min`
}
