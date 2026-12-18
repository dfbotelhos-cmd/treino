import type { Equipment } from './domain'

/* The onboarding answers. */

export type Goal = 'gain' | 'maintain' | 'lose'
export type Experience = 'none' | 'beginner' | 'intermediate' | 'advanced'

export const INJURIES = ['shoulder', 'elbow', 'wrist', 'lowerBack', 'knee'] as const
export type Injury = (typeof INJURIES)[number]

export interface OnboardingAnswers {
  age: number
  /** Only to keep a weight-loss target in the healthy range. */
  heightCm: number
  weightKg: number
  goal: Goal
  /** Same as weightKg when the goal is to keep the weight. */
  targetKg: number
  experience: Experience
  /** Weekdays (0 = Sunday … 6 = Saturday). */
  days: number[]
  minutesPerWorkout: number
  equipment: Equipment[]
  injuries: Injury[]
  favoriteExerciseIds: string[]
  avoidExerciseIds: string[]
  /** Current working load per exercise id (kg). */
  loads: Record<string, number>
}
