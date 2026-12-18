import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db'
import { sampleAnswers } from '../../test/answers'
import { addSampleWorkout } from '../../test/sampleWorkout'
import { needsOnboarding, saveAnswers, skipOnboarding } from './plan'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('plan repo', () => {
  it('a new account starts without fichas and needs the first questions; skipping saves nothing else', async () => {
    expect(await db.templates.count()).toBe(0)
    expect((await db.weekPlan.toArray()).every((d) => d.templateId === null)).toBe(true)
    expect(await needsOnboarding()).toBe(true)
    await skipOnboarding(123)
    expect(await needsOnboarding()).toBe(false)
    expect((await db.profile.get('me'))?.onboarding).toEqual({ status: 'skipped', at: 123 })
  })

  it('saving the answers sets the weight goal and today’s weight; fichas, week and history stay', async () => {
    await addSampleWorkout(db)
    await db.profile.put({ id: 'me', consentAt: 1, consentVersion: 1 })
    await db.sessions.put({ id: 's1', status: 'finished', templateId: 'push' } as never)
    const templatesBefore = await db.templates.toArray()
    const weekBefore = await db.weekPlan.toArray()
    const answers = sampleAnswers({ age: 16, weightKg: 57, goal: 'gain', targetKg: 64 })
    const now = new Date(2026, 11, 11, 9)

    await saveAnswers(answers, now)

    expect(await db.templates.toArray()).toEqual(templatesBefore)
    expect(await db.weekPlan.toArray()).toEqual(weekBefore)
    const settings = await db.settings.get('app')
    // +0.25 kg a week: 7 kg = 28 weeks after 11 Dec 2026.
    expect(settings).toMatchObject({
      bodyWeightGoal: { startDate: '2026-12-11', startKg: 57, targetKg: 64, targetDate: '2027-06-25' },
    })
    expect(settings?.soundEnabled).toBeDefined() // other settings stay
    expect(await db.bodyWeights.get('2026-12-11')).toEqual({ date: '2026-12-11', kg: 57 })
    expect(await db.sessions.get('s1')).toBeDefined()
    expect(await db.profile.get('me')).toMatchObject({ consentVersion: 1, answers, onboarding: { status: 'done' } })
  })
})
