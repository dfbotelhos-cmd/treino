import { describe, expect, it } from 'vitest'
import { exercisesWithHistory, exerciseTimeline, isRepsOnly } from './exerciseStats'
import { at, session } from './testSessions'

const s1 = session('s1', at(2026, 12, 7), { row: [[40, 12], [40, 10], null] })
const s2 = session('s2', at(2026, 12, 11), { row: [[45, 8], [45, 8]], curl: [[10, 12]] })
const s3 = session('s3', at(2026, 12, 14), { row: [[45, 10]] }, { isDeload: true })
const open = session('open', at(2026, 12, 15), { row: [[60, 10]] }, { status: 'inProgress' })

describe('exerciseTimeline', () => {
  it('one point per finished session, oldest first, with max load and best Epley 1RM', () => {
    const points = exerciseTimeline([s3, open, s1, s2], 'row')
    expect(points.map((p) => p.sessionId)).toEqual(['s1', 's2', 's3'])
    expect(points[0]).toMatchObject({ maxWeightKg: 40, bestE1rm: 56, maxReps: 12 })
    expect(points[1]).toMatchObject({ maxWeightKg: 45, bestE1rm: 57 })
    expect(points[0]?.sets).toHaveLength(2) // the undone set is left out
    expect(points[2]?.isDeload).toBe(true)
  })

  it('a session where the exercise had no set done is skipped', () => {
    const skipped = session('x', at(2026, 12, 9), { row: [null, null] })
    expect(exerciseTimeline([skipped], 'row')).toEqual([])
  })
})

describe('exercisesWithHistory', () => {
  it('most recently trained first, with records', () => {
    const list = exercisesWithHistory([s1, s2, s3, open])
    expect(list.map((e) => e.exerciseId)).toEqual(['row', 'curl'])
    expect(list[0]).toMatchObject({ sessions: 3, maxWeightKg: 45, bestE1rm: 60 })
  })
})

describe('isRepsOnly', () => {
  it('true only when no set ever had load', () => {
    const dips = exerciseTimeline([session('d', at(2026, 12, 7), { dips: [[0, 10], [0, 9]] })], 'dips')
    expect(isRepsOnly(dips)).toBe(true)
    expect(isRepsOnly(exerciseTimeline([s1], 'row'))).toBe(false)
    expect(isRepsOnly([])).toBe(false)
  })
})
