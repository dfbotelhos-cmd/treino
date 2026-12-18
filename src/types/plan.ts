/* The onboarding answers. */

export type Goal = 'gain' | 'maintain' | 'lose'
export type Experience = 'none' | 'beginner' | 'intermediate' | 'advanced'

export interface OnboardingAnswers {
  age: number
  weightKg: number
  goal: Goal
  /** Same as weightKg when the goal is to keep the weight. */
  targetKg: number
  /** Asked only to lose weight: keeps the target in the healthy range. */
  heightCm?: number
  experience: Experience
  /** Weekdays (0 = Sunday … 6 = Saturday). */
  days: number[]
}
