import { EQUIPMENT } from '../types/domain'
import type { OnboardingAnswers } from '../types/plan'

/** Answers of a made-up person, for tests. */
export function sampleAnswers(over: Partial<OnboardingAnswers> = {}): OnboardingAnswers {
  return {
    age: 25,
    sex: 'male',
    heightCm: 175,
    weightKg: 70,
    goal: 'gain',
    targetKg: 75,
    experience: 'intermediate',
    days: [1, 2, 3, 4, 5],
    minutesPerWorkout: 75,
    trainingTime: 'morning',
    equipment: [...EQUIPMENT],
    injuries: [],
    favoriteExerciseIds: [],
    avoidExerciseIds: [],
    loads: {},
    dietStyle: 'omnivore',
    allergies: [],
    dislikedFoodIds: [],
    likedFoodIds: [],
    mealsPerDay: 5,
    ...over,
  }
}
