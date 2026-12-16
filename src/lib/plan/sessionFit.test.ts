import { describe, expect, it } from 'vitest'
import { seedExercises } from '../../db/seed/exercises'
import { estimateTemplateSeconds } from '../time'
import { stretchRests, type Fitted } from './sessionFit'

const exercise = (id: string) => {
  const e = seedExercises.find((x) => x.id === id)
  if (!e) throw new Error(id)
  return e
}
const fitted = (id: string, restSec: number): Fitted => ({
  slot: { muscle: exercise(id).primaryMuscle, priority: 0, exercise: exercise(id), sets: 3, rank: 0 },
  item: {
    exerciseId: id, sets: 3, repMin: 8, repMax: 12, restSec, rirMin: 1, rirMax: 2, lastSetToFailure: false,
    execSecondsPerSet: 40, why: 'teste', notes: '',
  },
})
const seconds = (list: readonly Fitted[]) => estimateTemplateSeconds(list.map((f) => f.item))

describe('stretchRests', () => {
  it('adds 30 s of rest at a time until the range starts, never past its end', () => {
    const list = [fitted('supino-reto', 120), fitted('crucifixo', 90)]
    // 3 × (40 + 120) + 3 × (40 + 90) = 870 s; aim for 1000–1100.
    const out = stretchRests(list, 1000, 1100)
    expect(seconds(out)).toBeGreaterThanOrEqual(1000)
    expect(seconds(out)).toBeLessThanOrEqual(1100)
    expect(out.map((f) => f.item.restSec)).toEqual([150, 120])
  })

  it('stops at 3 min on compounds and 2:30 on isolations when the range is out of reach', () => {
    const out = stretchRests([fitted('supino-reto', 120), fitted('crucifixo', 90)], 5000, 6000)
    expect(out.map((f) => f.item.restSec)).toEqual([180, 150])
  })

  it('leaves a session already in the range as it is', () => {
    const list = [fitted('supino-reto', 120)]
    expect(stretchRests(list, 100, 1000)).toEqual(list)
  })
})
