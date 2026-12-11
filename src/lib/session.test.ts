import { describe, expect, it } from 'vitest'
import {
  adjustRest,
  createSession,
  finishSession,
  jumpToExercise,
  logSet,
  setEntryNote,
  skipRest,
  substituteExercise,
} from './session'
import { progress } from './workoutFlow'
import { seedTemplates } from '../db/seed/templates'

const pull = seedTemplates.find((t) => t.id === 'pull')
if (!pull) throw new Error('seed')
const T0 = 1_000_000

const start = () => createSession(pull, T0, 's1')

describe('createSession', () => {
  it('one entry per item with empty set slots, a snapshot of the template, at the first set', () => {
    const s = start()
    expect(s.entries).toHaveLength(9)
    expect(s.entries[0]?.sets).toEqual([null, null, null])
    expect(s.templateSnapshot).not.toBe(pull)
    expect(s.templateSnapshot.items).toEqual(pull.items)
    expect(s.position).toEqual({ entryIndex: 0, setIndex: 0 })
    expect(s.status).toBe('inProgress')
  })
})

describe('logSet', () => {
  it('records the set, moves on and starts the rest of the template', () => {
    const s = logSet(start(), 0, 0, { weightKg: 40, reps: 10 }, T0 + 5000)
    expect(s.entries[0]?.sets[0]).toEqual({ weightKg: 40, reps: 10, doneAt: T0 + 5000 })
    expect(s.position).toEqual({ entryIndex: 0, setIndex: 1 })
    expect(s.restEndsAt).toBe(T0 + 5000 + 120_000)
    expect(s.exerciseIds).toEqual(['puxada-alta'])
  })

  it('superset: no rest between the two exercises, rest after the pair', () => {
    let s = start()
    s = logSet(s, 7, 0, { weightKg: 10, reps: 15 }, T0)
    expect(s.position).toEqual({ entryIndex: 8, setIndex: 0 })
    expect(s.restEndsAt).toBeUndefined()
    s = logSet(s, 8, 0, { weightKg: 15, reps: 12 }, T0 + 1000)
    expect(s.position).toEqual({ entryIndex: 7, setIndex: 1 })
    expect(s.restEndsAt).toBe(T0 + 1000 + 90_000)
  })

  it('correcting a done set keeps the position and does not restart the rest', () => {
    let s = logSet(start(), 0, 0, { weightKg: 40, reps: 10 }, T0)
    s = skipRest(s)
    const fixed = logSet(s, 0, 0, { weightKg: 40, reps: 9 }, T0 + 9000)
    expect(fixed.entries[0]?.sets[0]?.reps).toBe(9)
    expect(fixed.position).toEqual(s.position)
    expect(fixed.restEndsAt).toBeUndefined()
  })

  it('the last set of the workout has no rest', () => {
    let s = start()
    pull.items.forEach((item, e) => {
      for (let k = 0; k < item.sets; k++) s = logSet(s, e, k, { weightKg: 10, reps: 10 }, T0)
    })
    expect(progress(s)).toEqual({ done: 27, total: 27 })
    expect(s.restEndsAt).toBeUndefined()
  })

  it('ignores invalid indexes', () => {
    const s = start()
    expect(logSet(s, 99, 0, { weightKg: 1, reps: 1 }, T0)).toBe(s)
    expect(logSet(s, 0, 5, { weightKg: 1, reps: 1 }, T0)).toBe(s)
  })
})

describe('rest timer', () => {
  it('+15 / −15 never goes below now; skip clears', () => {
    const s = logSet(start(), 0, 0, { weightKg: 40, reps: 10 }, T0)
    expect(adjustRest(s, 15, T0).restEndsAt).toBe(T0 + 135_000)
    expect(adjustRest(s, -15, T0).restEndsAt).toBe(T0 + 105_000)
    expect(adjustRest(s, -999, T0 + 1000).restEndsAt).toBe(T0 + 1000)
    expect(skipRest(s).restEndsAt).toBeUndefined()
  })
})

describe('substituteExercise', () => {
  it('swaps only in the session, remembers the original, and can be undone', () => {
    let s = substituteExercise(start(), 1, 'remada-maquina')
    expect(s.entries[1]).toMatchObject({ exerciseId: 'remada-maquina', substitutedFromId: 'remada-t' })
    expect(s.templateSnapshot.items[1]?.exerciseId).toBe('remada-t')
    s = substituteExercise(s, 1, 'remada-t')
    expect(s.entries[1]?.exerciseId).toBe('remada-t')
    expect(s.entries[1]?.substitutedFromId).toBeUndefined()
  })

  it('is refused after the first set of that exercise', () => {
    const s = logSet(start(), 1, 0, { weightKg: 30, reps: 10 }, T0)
    expect(substituteExercise(s, 1, 'remada-maquina')).toBe(s)
  })
})

describe('navigation, notes and finish', () => {
  it('jumpToExercise goes to its first open set', () => {
    let s = logSet(start(), 2, 0, { weightKg: 30, reps: 10 }, T0)
    s = jumpToExercise(s, 2)
    expect(s.position).toEqual({ entryIndex: 2, setIndex: 1 })
  })

  it('notes and finish', () => {
    let s = setEntryNote(start(), 0, 'dor no ombro')
    expect(s.entries[0]?.note).toBe('dor no ombro')
    s = logSet(s, 0, 0, { weightKg: 40, reps: 10 }, T0)
    s = finishSession(s, T0 + 60_000)
    expect(s).toMatchObject({ status: 'finished', finishedAt: T0 + 60_000 })
    expect(s.restEndsAt).toBeUndefined()
  })
})
