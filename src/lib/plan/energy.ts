import type { Goal, Sex } from '../../types/plan'

/*
 * Calories and macros, with the same steps as the diet doc:
 * Mifflin-St Jeor + light daily activity + training + growth (under 18) + goal.
 */

export interface EnergyInput {
  sex: Sex
  age: number
  heightCm: number
  weightKg: number
  goal: Goal
  trainingDays: number
  minutesPerWorkout: number
}

export interface EnergyLine {
  label: string
  kcal: number
  how: string
}

export interface EnergyTargets {
  bmr: number
  expenditure: number
  kcal: number
  proteinG: number
  fatG: number
  carbsG: number
  lines: EnergyLine[]
}

/** Weight training, vigorous effort (Compendium of Physical Activities): 6 METs. */
const TRAINING_MET = 6
const LIGHT_ACTIVITY = 0.2
const GROWTH = 0.1
const SURPLUS = 300
const FAT_SHARE = 0.27

export const isMinor = (age: number) => age < 18

const round = (n: number, step: number) => Math.round(n / step) * step

export function mifflinStJeor(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161)
}

/** Daily average of the training calories: METs × kg × hours per session × sessions per week / 7. */
export function trainingKcalPerDay(weightKg: number, minutesPerWorkout: number, trainingDays: number): number {
  return (TRAINING_MET * weightKg * (minutesPerWorkout / 60) * trainingDays) / 7
}

/**
 * Goal adjustment: +300 kcal to gain (about 1 kg a month, as in the doc); to lose, −15% capped at
 * −500 kcal, and only −10% under 18 (no aggressive deficit while growing).
 */
export function goalAdjustment(goal: Goal, expenditure: number, age: number): number {
  if (goal === 'gain') return SURPLUS
  if (goal === 'maintain') return 0
  return -Math.min(expenditure * (isMinor(age) ? 0.1 : 0.15), 500)
}

export function energyTargets(input: EnergyInput): EnergyTargets {
  const { sex, age, heightCm, weightKg, goal } = input
  const bmr = mifflinStJeor(sex, weightKg, heightCm, age)
  const daily = bmr * LIGHT_ACTIVITY
  const training = trainingKcalPerDay(weightKg, input.minutesPerWorkout, input.trainingDays)
  const growth = isMinor(age) ? (bmr + daily + training) * GROWTH : 0
  const expenditure = bmr + daily + training + growth
  const adjust = goalAdjustment(goal, expenditure, age)
  // Never below the basal metabolism.
  const kcal = round(Math.max(bmr, expenditure + adjust), 50)

  // 2 g/kg: inside the doc's 1,6–2,2 g/kg, for every goal.
  const proteinG = round(Math.min(2 * weightKg, 250), 5)
  const fatG = round(Math.max((kcal * FAT_SHARE) / 9, 0.8 * weightKg), 5)
  const carbsG = Math.max(0, round((kcal - proteinG * 4 - fatG * 9) / 4, 5))

  const lines: EnergyLine[] = [
    { label: 'Metabolismo basal', kcal: Math.round(bmr), how: `Fórmula de Mifflin-St Jeor (${weightKg} kg, ${heightCm} cm, ${age} anos)` },
    { label: 'Dia a dia', kcal: Math.round(daily), how: 'Atividade leve: +20% do basal' },
    {
      label: 'Treino',
      kcal: Math.round(training),
      how: `${input.trainingDays}× de ${input.minutesPerWorkout} min por semana, média por dia`,
    },
  ]
  if (growth > 0) lines.push({ label: 'Crescimento', kcal: Math.round(growth), how: 'Menores de 18 gastam ~10% a mais que a fórmula prevê' })
  lines.push({ label: 'Gasto estimado', kcal: round(expenditure, 50), how: 'Soma' })
  if (adjust !== 0) {
    lines.push({
      label: adjust > 0 ? 'Superávit' : 'Déficit',
      kcal: Math.round(adjust),
      how: adjust > 0 ? 'Para ganhar ~1 kg por mês' : isMinor(age) ? 'Leve (−10%): você ainda está crescendo' : 'Moderado: −15%, no máximo −500 kcal',
    })
  }
  return { bmr: Math.round(bmr), expenditure: Math.round(expenditure), kcal, proteinG, fatG, carbsG, lines }
}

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
