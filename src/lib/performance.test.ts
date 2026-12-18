import { describe, expect, it } from 'vitest'
import {
  findRecords,
  formatPerformance,
  lastPerformance,
  loadMultiplier,
  prefill,
  sessionVolumeKg,
  summarize,
} from './performance'
import { epley1RM } from './oneRm'
import { createSession, finishSession, logSet } from './session'
import { sampleTemplates } from '../test/sampleWorkout'
import { seedExercises } from '../db/seed/exercises'
import type { Session, SetLog } from '../types/domain'

const exercises = new Map(seedExercises.map((e) => [e.id, e]))
const push = sampleTemplates.find((t) => t.id === 'push')
if (!push) throw new Error('seed')
const set = (weightKg: number, reps: number): SetLog => ({ weightKg, reps, doneAt: 0 })

function doneSession(id: string, at: number, entryIndex: number, sets: [number, number][]): Session {
  let s = createSession(push!, at, id)
  sets.forEach(([w, r], k) => {
    s = logSet(s, entryIndex, k, { weightKg: w, reps: r }, at + k)
  })
  return finishSession(s, at + 3_600_000)
}

describe('epley1RM', () => {
  it('weight × (1 + reps/30); 1 rep = weight; 0 when empty', () => {
    expect(epley1RM(100, 10)).toBe(133.3)
    expect(epley1RM(100, 1)).toBe(100)
    expect(epley1RM(0, 10)).toBe(0)
    expect(epley1RM(50, 0)).toBe(0)
  })
})

describe('formatPerformance', () => {
  it('compacts what it can', () => {
    expect(formatPerformance([set(20, 10), set(20, 10), set(20, 10)])).toBe('3×10 com 20 kg')
    expect(formatPerformance([set(20, 10), set(20, 9), set(20, 8)])).toBe('10, 9, 8 com 20 kg')
    expect(formatPerformance([set(20, 10), set(22.5, 8)])).toBe('20 kg×10, 22,5 kg×8')
    expect(formatPerformance([])).toBe('—')
  })
})

describe('lastPerformance', () => {
  it('newest session that actually has sets for the exercise', () => {
    const older = doneSession('a', 1, 1, [[40, 10]])
    const newer = doneSession('b', 2, 0, [[20, 12]]) // supino reto not done here
    expect(lastPerformance([newer, older], 'supino-reto')).toEqual([{ weightKg: 40, reps: 10, doneAt: 1 }])
    expect(lastPerformance([newer, older], 'elevacao-lateral')).toBeUndefined()
  })
})

describe('prefill', () => {
  const entry = { templateItemId: 'x', exerciseId: 'x', note: '', sets: [null, null, null] }

  it('uses last time for the same set', () => {
    expect(prefill(entry, 1, [set(20, 12), set(20, 10), set(20, 9)], { repMin: 8 })).toEqual({ weightKg: 20, reps: 10 })
  })

  it("weight follows today's earlier set; same load as last time → reps follow last time", () => {
    const today = { ...entry, sets: [set(20, 12), null, null] }
    expect(prefill(today, 1, [set(20, 12), set(20, 11), set(20, 10)], { repMin: 8 })).toEqual({ weightKg: 20, reps: 11 })
  })

  it("heavier than last time today → reps follow today's previous set (last time's reps no longer apply)", () => {
    const today = { ...entry, sets: [set(22, 10), null, null] }
    expect(prefill(today, 1, [set(20, 12), set(20, 11), set(20, 10)], { repMin: 8 })).toEqual({ weightKg: 22, reps: 10 })
  })

  it('target load from progression: used before the first set, reps start at the bottom of the range', () => {
    const last = [set(20, 12), set(20, 12), set(20, 12)]
    expect(prefill(entry, 0, last, { repMin: 8 }, 22)).toEqual({ weightKg: 22, reps: 8 })
    expect(prefill(entry, 0, last, { repMin: 8 }, 20)).toEqual({ weightKg: 20, reps: 12 })
  })

  it('last time had fewer sets: uses its last set', () => {
    expect(prefill(entry, 2, [set(20, 12)], { repMin: 8 })).toEqual({ weightKg: 20, reps: 12 })
  })

  it('first time ever: no weight and bottom of the range', () => {
    expect(prefill(entry, 0, undefined, { repMin: 8 })).toEqual({ weightKg: 0, reps: 8 })
  })

  it('a done set shows what was done', () => {
    const today = { ...entry, sets: [set(30, 7), null, null] }
    expect(prefill(today, 0, [set(20, 12)], { repMin: 8 })).toEqual({ weightKg: 30, reps: 7 })
  })
})

describe('volume', () => {
  it('two dumbbells count double; one-arm and machines count once', () => {
    expect(loadMultiplier(exercises.get('supino-inclinado-halteres'))).toBe(2)
    expect(loadMultiplier(exercises.get('remada-serrote'))).toBe(1)
    expect(loadMultiplier(exercises.get('supino-reto'))).toBe(1)
    const s = doneSession('v', 0, 0, [[20, 10], [20, 10]]) // inclined DB press
    expect(sessionVolumeKg(s, exercises)).toBe(800)
  })
})

describe('records', () => {
  it('heavier weight and better 1RM are records; first time is not', () => {
    const before = doneSession('a', 1, 1, [[40, 10]])
    const today = doneSession('b', 2, 1, [[42.5, 8]])
    const recs = findRecords(today, [before])
    expect(recs.map((r) => r.kind)).toEqual(['weight', 'e1rm'])
    expect(recs[0]).toMatchObject({ exerciseId: 'supino-reto', value: 42.5, previous: 40 })
    expect(findRecords(before, [])).toEqual([])
  })

  it('more reps at the same weight is a 1RM record only', () => {
    const before = doneSession('a', 1, 1, [[40, 8]])
    const today = doneSession('b', 2, 1, [[40, 10]])
    expect(findRecords(today, [before]).map((r) => r.kind)).toEqual(['e1rm'])
  })
})

describe('summarize', () => {
  it('real vs estimated duration and set counts', () => {
    const s = doneSession('a', 0, 1, [[40, 10]])
    const sum = summarize(s, [], exercises)
    expect(sum.durationSec).toBe(3600)
    expect(sum.estimatedSec).toBe(3600)
    expect(sum.setsDone).toBe(1)
    expect(sum.setsPlanned).toBe(22)
  })
})
