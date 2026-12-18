import { describe, expect, it } from 'vitest'
import { buildSteps, nextUndoneStepIndex } from './workoutFlow'
import { createSession, logSet } from './session'
import { sampleTemplates } from '../test/sampleWorkout'
import type { TemplateItem } from '../types/domain'

const pull = sampleTemplates.find((t) => t.id === 'pull')
if (!pull) throw new Error('seed')

function item(id: string, sets: number, restSec: number, group?: string): TemplateItem {
  return {
    id,
    exerciseId: id,
    sets,
    repMin: 8,
    repMax: 12,
    restSec,
    rirMin: 1,
    rirMax: 2,
    lastSetToFailure: false,
    execSecondsPerSet: 40,
    why: 'x',
    notes: '',
    ...(group ? { supersetGroupId: group } : {}),
  }
}

describe('buildSteps', () => {
  it('single exercises: every set with its rest; no rest after the very last set', () => {
    const steps = buildSteps([item('a', 2, 120), item('b', 1, 90)])
    expect(steps).toEqual([
      { entryIndex: 0, setIndex: 0, restAfterSec: 120 },
      { entryIndex: 0, setIndex: 1, restAfterSec: 120 },
      { entryIndex: 1, setIndex: 0, restAfterSec: 0 },
    ])
  })

  it('superset alternates A, B and rests only after the pair', () => {
    const steps = buildSteps([item('a', 2, 120, 'g'), item('b', 2, 90, 'g'), item('c', 1, 60)])
    expect(steps.map((s) => [s.entryIndex, s.setIndex, s.restAfterSec])).toEqual([
      [0, 0, 0],
      [1, 0, 90],
      [0, 1, 0],
      [1, 1, 90],
      [2, 0, 0],
    ])
  })

  it('superset with uneven sets: the extra round rests after the only exercise left', () => {
    const steps = buildSteps([item('a', 3, 120, 'g'), item('b', 2, 90, 'g'), item('c', 1, 60)])
    expect(steps.map((s) => [s.entryIndex, s.setIndex, s.restAfterSec]).slice(4)).toEqual([
      [0, 2, 90],
      [2, 0, 0],
    ])
  })

  it('Pull seed has 27 sets', () => {
    expect(buildSteps(pull.items)).toHaveLength(27)
  })
})

describe('nextUndoneStepIndex', () => {
  it('wraps around to sets that were skipped', () => {
    const steps = buildSteps([item('a', 2, 60), item('b', 1, 60)])
    let s = createSession({ id: 't', name: 'T', order: 0, items: [item('a', 2, 60), item('b', 1, 60)] }, 0, 's')
    s = logSet(s, 0, 1, { weightKg: 10, reps: 10 }, 1)
    s = logSet(s, 1, 0, { weightKg: 10, reps: 10 }, 2)
    expect(nextUndoneStepIndex(steps, s, 2)).toBe(0)
  })
})
