import type { Exercise } from '../../types/domain'
import type { OnboardingAnswers } from '../../types/plan'
import { targetDate } from './weightGoal'
import { generateWorkout, type WorkoutPlan } from './workout'

export interface GeneratedPlan {
  workout: WorkoutPlan
  /** YYYY-MM-DD */
  targetDate: string
}

/** Everything the first questions produce: the workout and the date to reach the target weight. */
export function buildPlan(answers: OnboardingAnswers, library: readonly Exercise[], now: Date): GeneratedPlan {
  return {
    workout: generateWorkout(answers, library),
    targetDate: targetDate(now, answers.weightKg, answers.targetKg, answers.goal, answers.age),
  }
}
