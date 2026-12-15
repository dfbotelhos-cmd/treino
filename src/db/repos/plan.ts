import { db, type AppDB } from '../db'
import { toIsoDate } from '../../lib/dates'
import type { GeneratedPlan } from '../../lib/plan/buildPlan'
import { generateWorkout } from '../../lib/plan/workout'
import { WORKOUT_VERSION } from '../../lib/plan/workoutVersion'
import { inSeedOrder } from '../seed/exercises'
import type { OnboardingAnswers } from '../../types/plan'
import type { Profile } from '../../types/domain'

/** The first questions were never answered nor skipped on this account. */
export async function needsOnboarding(target: AppDB = db): Promise<boolean> {
  return !(await target.profile.get('me'))?.onboarding
}

export async function savedAnswers(): Promise<OnboardingAnswers | undefined> {
  return (await db.profile.get('me'))?.answers
}

async function markOnboarding(patch: Partial<Profile>): Promise<void> {
  const current = (await db.profile.get('me')) ?? { id: 'me' as const }
  await db.profile.put({ ...current, ...patch })
}

/** "Pular": keeps the current workouts and diet; the questions stay available in Ajustes. */
export async function skipOnboarding(now = Date.now()): Promise<void> {
  await db.transaction('rw', db.profile, () => markOnboarding({ onboarding: { status: 'skipped', at: now } }))
}

/**
 * Uses the plan: replaces the templates and the week, sets the diet targets, the menu and the weight goal,
 * and records today's weight. Past sessions keep their own copy of the template, so history is untouched.
 */
export async function applyPlan(answers: OnboardingAnswers, plan: GeneratedPlan, now = new Date()): Promise<void> {
  const today = toIsoDate(now)
  await db.transaction('rw', [db.templates, db.weekPlan, db.settings, db.bodyWeights, db.profile], async () => {
    await db.templates.clear()
    await db.templates.bulkPut(plan.workout.templates)
    await db.weekPlan.bulkPut(plan.workout.weekPlan)
    const settings = await db.settings.get('app')
    if (settings) {
      await db.settings.put({
        ...settings,
        heightCm: answers.heightCm,
        dietTargets: { kcal: plan.energy.kcal, proteinG: plan.energy.proteinG },
        bodyWeightGoal: { startDate: today, startKg: answers.weightKg, targetDate: plan.targetDate, targetKg: answers.targetKg },
        dietPlan: plan.diet,
      })
    }
    await db.bodyWeights.put({ date: today, kg: answers.weightKg })
    await markOnboarding({ answers, onboarding: { status: 'done', at: now.getTime() }, workoutVersion: WORKOUT_VERSION })
  })
}

/**
 * New fichas from the saved answers with the current builder: replaces the templates and the week only.
 * Diet, weight goal and history stay. Returns false when there are no saved answers.
 */
export async function rebuildWorkout(): Promise<boolean> {
  return db.transaction('rw', [db.templates, db.weekPlan, db.profile, db.exercises], async () => {
    const profile = await db.profile.get('me')
    if (!profile?.answers) return false
    const workout = generateWorkout(profile.answers, inSeedOrder(await db.exercises.toArray()))
    await db.templates.clear()
    await db.templates.bulkPut(workout.templates)
    await db.weekPlan.bulkPut(workout.weekPlan)
    await db.profile.put({ ...profile, workoutVersion: WORKOUT_VERSION })
    return true
  })
}

/** "Agora não": the fichas stay; Ajustes → Refazer perguntas still builds new ones. */
export async function declineWorkoutRebuild(): Promise<void> {
  await db.transaction('rw', db.profile, async () => markOnboarding({ workoutVersion: WORKOUT_VERSION }))
}
