import { describe, expect, it } from 'vitest'
import { inSeedOrder, seedExercises } from '../../db/seed/exercises'
import { sampleAnswers } from '../../test/answers'
import { estimateTemplateSeconds } from '../time'
import { chooseSplit, splitSets } from './split'
import { generateWorkout, INJURY_BLOCKS } from './workout'

const byId = new Map(seedExercises.map((e) => [e.id, e]))
const allIds = (plan: ReturnType<typeof generateWorkout>) => plan.templates.flatMap((t) => t.items.map((i) => i.exerciseId))

describe('chooseSplit', () => {
  it('picks the split by number of days and names repeated sessions A, B, C', () => {
    expect(chooseSplit(3).sessions.map((s) => s.name)).toEqual(['Corpo todo A', 'Corpo todo B', 'Corpo todo C'])
    expect(chooseSplit(4).sessions.map((s) => s.name)).toEqual(['Superior A', 'Inferior A', 'Superior B', 'Inferior B'])
    expect(chooseSplit(5).sessions.map((s) => s.name)).toEqual(['Push', 'Pull', 'Pernas', 'Superior', 'Inferior'])
    expect(chooseSplit(6).sessions.map((s) => s.id)).toEqual([
      'plan-push-a', 'plan-pull-a', 'plan-legs-a', 'plan-push-b', 'plan-pull-b', 'plan-legs-b',
    ])
  })

  it('keeps 2 to 6 days', () => {
    expect(chooseSplit(1).sessions).toHaveLength(2)
    expect(chooseSplit(7).sessions).toHaveLength(6)
  })
})

describe('splitSets', () => {
  it('spreads sets over exercises, 2 to 4 each', () => {
    expect(splitSets(1.4)).toEqual([2])
    expect(splitSets(4)).toEqual([4])
    expect(splitSets(7)).toEqual([4, 3])
    expect(splitSets(9)).toEqual([3, 3, 3])
  })
})

describe('generateWorkout', () => {
  it('builds one template per training day, in the chosen weekdays, within the time', () => {
    const plan = generateWorkout(sampleAnswers({ days: [5, 1, 3, 2, 4] }), seedExercises)
    expect(plan.templates).toHaveLength(5)
    expect(plan.weekPlan.map((d) => d.templateId)).toEqual([null, 'plan-push', 'plan-pull', 'plan-legs', 'plan-upper', 'plan-lower', null])
    for (const t of plan.templates) {
      expect(t.items.length).toBeGreaterThan(2)
      expect(estimateTemplateSeconds(t.items)).toBeLessThanOrEqual(75 * 60)
      expect(new Set(t.items.map((i) => i.id)).size).toBe(t.items.length)
    }
  })

  it('gives the big muscles 10–20 sets a week when there is time', () => {
    const plan = generateWorkout(sampleAnswers({ minutesPerWorkout: 90 }), seedExercises)
    for (const m of ['chest', 'back', 'quads'] as const) {
      expect(plan.weeklySets[m]).toBeGreaterThanOrEqual(10)
      expect(plan.weeklySets[m]).toBeLessThanOrEqual(20)
    }
  })

  it('puts compounds before isolations', () => {
    const plan = generateWorkout(sampleAnswers(), seedExercises)
    for (const t of plan.templates) {
      const compound = t.items.map((i) => byId.get(i.exerciseId)?.isCompound)
      expect(compound.indexOf(false) === -1 || !compound.slice(compound.indexOf(false)).includes(true)).toBe(true)
    }
  })

  it('uses only the equipment available and warns about muscles left without exercise', () => {
    const plan = generateWorkout(sampleAnswers({ equipment: ['dumbbell'] }), seedExercises)
    expect(allIds(plan).every((id) => byId.get(id)?.equipment === 'dumbbell')).toBe(true)
    expect(plan.warnings.join(' ')).toMatch(/Sem exercício para .*posterior de coxa/)
  })

  it('leaves out avoided exercises and the ones that load an injured region', () => {
    const plan = generateWorkout(sampleAnswers({ injuries: ['knee'], avoidExerciseIds: ['supino-reto'] }), seedExercises)
    const ids = allIds(plan)
    for (const id of [...INJURY_BLOCKS.knee, 'supino-reto']) expect(ids).not.toContain(id)
    expect(plan.warnings.join(' ')).toMatch(/médico ou fisioterapeuta/)
  })

  it('always includes a favorite and starts from the loads given', () => {
    const plan = generateWorkout(
      sampleAnswers({ favoriteExerciseIds: ['crucifixo'], loads: { 'puxada-alta': 45 } }),
      seedExercises,
    )
    expect(allIds(plan)).toContain('crucifixo')
    const pulldown = plan.templates.flatMap((t) => t.items).find((i) => i.exerciseId === 'puxada-alta')
    expect(pulldown?.startKg).toBe(45)
  })

  it('cuts sets to fit short sessions and says so', () => {
    const plan = generateWorkout(sampleAnswers({ minutesPerWorkout: 45, experience: 'advanced' }), seedExercises)
    for (const t of plan.templates) expect(estimateTemplateSeconds(t.items)).toBeLessThanOrEqual(45 * 60)
    expect(plan.warnings.join(' ')).toMatch(/Para caber em 45 min/)
  })

  it('is easier for beginners: 2–3 reps in reserve, no failure', () => {
    const plan = generateWorkout(sampleAnswers({ experience: 'none', days: [1, 3, 5] }), seedExercises)
    const items = plan.templates.flatMap((t) => t.items)
    expect(items.every((i) => i.rirMin === 2 && i.rirMax === 3 && !i.lastSetToFailure)).toBe(true)
    expect(plan.templates.map((t) => t.name)).toEqual(['Corpo todo A', 'Corpo todo B', 'Corpo todo C'])
  })

  it('is deterministic', () => {
    expect(generateWorkout(sampleAnswers(), seedExercises)).toEqual(generateWorkout(sampleAnswers(), seedExercises))
  })

  it('gets the same plan from the database order (by id) once put back in the doc order', () => {
    const byIdOrder = [...seedExercises].sort((a, b) => a.id.localeCompare(b.id))
    expect(generateWorkout(sampleAnswers(), inSeedOrder(byIdOrder))).toEqual(generateWorkout(sampleAnswers(), seedExercises))
  })
})
