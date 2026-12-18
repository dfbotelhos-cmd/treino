import type { Goal } from '../../types/plan'

/* The weight goal from the first questions: a healthy pace, the date to reach it, and a healthy floor. */

export const isMinor = (age: number) => age < 18

/** Healthy pace per week: +0.25 kg to gain (1 kg/month); −0.5 kg to lose (−0.25 kg under 18). */
export function weeklyPaceKg(goal: Goal, age: number): number {
  if (goal === 'gain') return 0.25
  if (goal === 'lose') return isMinor(age) ? 0.25 : 0.5
  return 0
}

/** Date (YYYY-MM-DD) to reach the target weight at a healthy pace. Keeping the weight: 3 months. */
export function targetDate(start: Date, weightKg: number, targetKg: number, goal: Goal, age: number): string {
  const pace = weeklyPaceKg(goal, age)
  const weeks = pace > 0 ? Math.max(4, Math.ceil(Math.abs(targetKg - weightKg) / pace)) : 13
  const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + weeks * 7)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Lowest weight in the healthy range for a height (BMI 18.5), rounded up to 0.5 kg. */
export function minHealthyKg(heightCm: number): number {
  const m = heightCm / 100
  return Math.ceil(18.5 * m * m * 2) / 2
}
