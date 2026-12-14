import type { Exercise } from '../../types/domain'
import type { DietPlan, OnboardingAnswers } from '../../types/plan'
import { energyTargets, isMinor, targetDate, type EnergyTargets } from './energy'
import { buildMenu } from './menu'
import { generateWorkout, type WorkoutPlan } from './workout'

export interface GeneratedPlan {
  workout: WorkoutPlan
  energy: EnergyTargets
  diet: DietPlan
  /** YYYY-MM-DD */
  targetDate: string
}

/** Everything the first questions produce: workout, calories and menu, and the date to reach the target weight. */
export function buildPlan(answers: OnboardingAnswers, library: readonly Exercise[], now: Date): GeneratedPlan {
  const workout = generateWorkout(answers, library)
  const energy = energyTargets({
    sex: answers.sex,
    age: answers.age,
    heightCm: answers.heightCm,
    weightKg: answers.weightKg,
    goal: answers.goal,
    trainingDays: answers.days.length,
    minutesPerWorkout: answers.minutesPerWorkout,
  })
  const diet = buildMenu(
    {
      kcal: energy.kcal,
      proteinG: energy.proteinG,
      mealsPerDay: answers.mealsPerDay,
      trainingTime: answers.trainingTime,
      rules: { style: answers.dietStyle, allergies: answers.allergies, dislikedFoodIds: answers.dislikedFoodIds },
      likedFoodIds: answers.likedFoodIds,
      minor: isMinor(answers.age),
      now: now.getTime(),
    },
    energy.fatG,
    energy.carbsG,
  )
  return {
    workout,
    energy,
    diet,
    targetDate: targetDate(now, answers.weightKg, answers.targetKg, answers.goal, answers.age),
  }
}
