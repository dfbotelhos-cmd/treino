import type { Equipment } from './domain'

/* The onboarding answers and the diet built from them. */

export type Sex = 'male' | 'female'
export type Goal = 'gain' | 'maintain' | 'lose'
export type Experience = 'none' | 'beginner' | 'intermediate' | 'advanced'
export type TrainingTime = 'morning' | 'afternoon' | 'evening'
export type DietStyle = 'omnivore' | 'noRedMeat' | 'vegetarian' | 'vegan'

export const INJURIES = ['shoulder', 'elbow', 'wrist', 'lowerBack', 'knee'] as const
export type Injury = (typeof INJURIES)[number]

export const ALLERGENS = ['milk', 'egg', 'peanut', 'treeNuts', 'gluten', 'soy', 'fish', 'shellfish'] as const
export type Allergen = (typeof ALLERGENS)[number]

export interface OnboardingAnswers {
  age: number
  sex: Sex
  heightCm: number
  weightKg: number
  goal: Goal
  /** Same as weightKg when the goal is to keep the weight. */
  targetKg: number
  experience: Experience
  /** Weekdays (0 = Sunday … 6 = Saturday). */
  days: number[]
  minutesPerWorkout: number
  trainingTime: TrainingTime
  equipment: Equipment[]
  injuries: Injury[]
  favoriteExerciseIds: string[]
  avoidExerciseIds: string[]
  /** Current working load per exercise id (kg). */
  loads: Record<string, number>
  dietStyle: DietStyle
  allergies: Allergen[]
  /** Food ids from the food table. */
  dislikedFoodIds: string[]
  likedFoodIds: string[]
  mealsPerDay: number
}

export interface PlannedFood {
  foodId: string
  grams: number
  /** "2 pães franceses (100 g)" */
  text: string
}

export interface PlannedMeal {
  id: string
  time: string
  name: string
  items: PlannedFood[]
  kcal: number
  proteinG: number
  carbsG: number
  fatG: number
  why: string
}

/** A menu built from the answers (absent = the menu from the user's own diet doc). */
export interface DietPlan {
  createdAt: number
  kcal: number
  proteinG: number
  carbsG: number
  fatG: number
  meals: PlannedMeal[]
  allergies: Allergen[]
  /** Words shown in red anywhere in the diet screen (allergens and foods the person does not eat). */
  avoidTerms: string[]
  swaps: string[][]
  notes: string[]
}
