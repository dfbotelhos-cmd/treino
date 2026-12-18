import type { OnboardingAnswers } from '../types/plan'

/** Answers of a made-up person, for tests. */
export function sampleAnswers(over: Partial<OnboardingAnswers> = {}): OnboardingAnswers {
  return {
    age: 25,
    weightKg: 70,
    goal: 'gain',
    targetKg: 75,
    experience: 'intermediate',
    days: [1, 2, 3, 4, 5],
    ...over,
  }
}
