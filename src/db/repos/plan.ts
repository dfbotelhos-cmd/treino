import { db, type AppDB } from '../db'
import { toIsoDate } from '../../lib/dates'
import { targetDate } from '../../lib/plan/weightGoal'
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

/** "Pular": nothing is saved; the questions stay available in Ajustes. */
export async function skipOnboarding(now = Date.now()): Promise<void> {
  await db.transaction('rw', db.profile, () => markOnboarding({ onboarding: { status: 'skipped', at: now } }))
}

/**
 * Saves the answers: the weight goal (with a healthy date to reach it) and today's weight.
 * The fichas and the week are not touched: the person builds them.
 */
export async function saveAnswers(answers: OnboardingAnswers, now = new Date()): Promise<void> {
  const today = toIsoDate(now)
  const date = targetDate(now, answers.weightKg, answers.targetKg, answers.goal, answers.age)
  await db.transaction('rw', [db.settings, db.bodyWeights, db.profile], async () => {
    const settings = await db.settings.get('app')
    if (settings) {
      await db.settings.put({
        ...settings,
        bodyWeightGoal: { startDate: today, startKg: answers.weightKg, targetDate: date, targetKg: answers.targetKg },
      })
    }
    await db.bodyWeights.put({ date: today, kg: answers.weightKg })
    await markOnboarding({ answers, onboarding: { status: 'done', at: now.getTime() } })
  })
}
