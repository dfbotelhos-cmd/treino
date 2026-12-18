import { afterEach, describe, expect, it } from 'vitest'
import { AppDB } from '../db'
import { seedExercises } from './exercises'
import { sampleTemplates, sampleWeekPlan } from '../../test/sampleWorkout'

describe('seed integrity', () => {
  const ids = new Set(seedExercises.map((e) => e.id))

  it('exercise ids are unique', () => {
    expect(ids.size).toBe(seedExercises.length)
  })

  it('every sample ficha item references an existing exercise and has a "why"', () => {
    for (const t of sampleTemplates) {
      for (const item of t.items) {
        expect(ids.has(item.exerciseId), item.exerciseId).toBe(true)
        expect(item.why.trim().length, item.id).toBeGreaterThan(0)
        expect(item.repMin).toBeLessThanOrEqual(item.repMax)
      }
    }
  })

  it('substitutes exist and are symmetric', () => {
    for (const e of seedExercises) {
      for (const sub of e.substituteIds) {
        expect(ids.has(sub), sub).toBe(true)
        expect(seedExercises.find((x) => x.id === sub)?.substituteIds).toContain(e.id)
      }
    }
  })

  it('sample week: 6 training days (Push, Pull, Pernas A, Push, Pull, Pernas B) and Sunday off', () => {
    const byDay = Object.fromEntries(sampleWeekPlan.map((d) => [d.day, d.templateId]))
    expect(byDay).toEqual({ 0: null, 1: 'push', 2: 'pull', 3: 'legs-a', 4: 'push', 5: 'pull', 6: 'legs-b' })
  })
})

describe('database populate', () => {
  let db: AppDB | undefined

  afterEach(async () => {
    await db?.delete()
  })

  it('creates the library and settings on first open; no fichas, a week of rest', async () => {
    db = new AppDB('test-populate')
    await db.open()
    expect(await db.exercises.count()).toBe(seedExercises.length)
    expect(await db.templates.count()).toBe(0)
    expect(await db.weekPlan.count()).toBe(7)
    expect((await db.weekPlan.toArray()).every((d) => d.templateId === null)).toBe(true)
    expect((await db.settings.get('app'))?.loadIncrements.dumbbell).toBe(2)
    expect((await db.meta.get('seedVersion'))?.value).toBe(1)
  })

  it('does not re-seed (or wipe data) when reopened', async () => {
    db = new AppDB('test-reopen')
    await db.open()
    await db.bodyWeights.add({ date: '2026-12-11', kg: 57 })
    db.close()
    db = new AppDB('test-reopen')
    await db.open()
    expect(await db.bodyWeights.count()).toBe(1)
    expect(await db.exercises.count()).toBe(seedExercises.length)
  })
})
