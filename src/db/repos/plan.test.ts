import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db'
import { seedExercises } from '../seed/exercises'
import { buildPlan } from '../../lib/plan/buildPlan'
import { sampleAnswers } from '../../test/answers'
import { applyPlan, needsOnboarding, skipOnboarding } from './plan'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('plan repo', () => {
  it('a new account still needs the first questions; skipping keeps the doc workouts', async () => {
    expect(await needsOnboarding()).toBe(true)
    await skipOnboarding(123)
    expect(await needsOnboarding()).toBe(false)
    expect((await db.profile.get('me'))?.onboarding).toEqual({ status: 'skipped', at: 123 })
    expect(await db.templates.get('push')).toBeDefined()
  })

  it('using the plan replaces workouts, week and diet; keeps history and consent', async () => {
    await db.profile.put({ id: 'me', consentAt: 1, consentVersion: 1 })
    await db.sessions.put({ id: 's1', status: 'finished', templateId: 'push' } as never)
    const answers = sampleAnswers({ weightKg: 57, heightCm: 168, targetKg: 64, loads: { 'supino-reto': 40 } })
    const now = new Date(2026, 11, 11, 9)
    const plan = buildPlan(answers, seedExercises, now)

    await applyPlan(answers, plan, now)

    const templates = await db.templates.toArray()
    expect(templates.map((t) => t.id).sort()).toEqual(plan.workout.templates.map((t) => t.id).sort())
    expect(await db.templates.get('push')).toBeUndefined()
    expect((await db.weekPlan.get(1))?.templateId).toBe(plan.workout.weekPlan.find((d) => d.day === 1)?.templateId)
    const settings = await db.settings.get('app')
    expect(settings).toMatchObject({
      heightCm: 168,
      dietTargets: { kcal: plan.energy.kcal, proteinG: plan.energy.proteinG },
      bodyWeightGoal: { startDate: '2026-12-11', startKg: 57, targetKg: 64, targetDate: plan.targetDate },
    })
    expect(settings?.dietPlan?.meals).toHaveLength(5)
    expect(settings?.soundEnabled).toBeDefined() // other settings stay
    expect(await db.bodyWeights.get('2026-12-11')).toEqual({ date: '2026-12-11', kg: 57 })
    expect(await db.sessions.get('s1')).toBeDefined()
    const profile = await db.profile.get('me')
    expect(profile).toMatchObject({ consentVersion: 1, answers, onboarding: { status: 'done' } })
  })
})
