import { describe, expect, it } from 'vitest'
import { estimateBlockSeconds, estimateTemplateSeconds, formatMinutes, groupIntoBlocks } from './time'
import { sampleTemplates } from '../test/sampleWorkout'

const template = (id: string) => {
  const t = sampleTemplates.find((x) => x.id === id)
  if (!t) throw new Error(id)
  return t
}

describe('estimateBlockSeconds', () => {
  it('single exercise: sets × (exec + rest), rest after the last set included', () => {
    expect(estimateBlockSeconds([{ sets: 3, execSecondsPerSet: 60, restSec: 120 }])).toBe(540)
  })

  it('superset: both execs + one rest (the last item rest) per round', () => {
    const block = [
      { sets: 3, execSecondsPerSet: 50, restSec: 120, supersetGroupId: 'a' },
      { sets: 3, execSecondsPerSet: 45, restSec: 90, supersetGroupId: 'a' },
    ]
    expect(estimateBlockSeconds(block)).toBe(3 * (50 + 45 + 90))
  })

  it('superset with different set counts: extra rounds only count the exercise that still has sets', () => {
    const block = [
      { sets: 4, execSecondsPerSet: 40, restSec: 60, supersetGroupId: 'a' },
      { sets: 2, execSecondsPerSet: 30, restSec: 60, supersetGroupId: 'a' },
    ]
    // rounds 1–2: 40 + 30 + 60; rounds 3–4: 40 + 60
    expect(estimateBlockSeconds(block)).toBe(2 * 130 + 2 * 100)
  })

  it('empty block and zero sets are 0', () => {
    expect(estimateBlockSeconds([])).toBe(0)
    expect(estimateBlockSeconds([{ sets: 0, execSecondsPerSet: 60, restSec: 120 }])).toBe(0)
  })
})

describe('groupIntoBlocks', () => {
  it('groups only consecutive items with the same superset id', () => {
    const items = [
      { sets: 3, execSecondsPerSet: 1, restSec: 1, supersetGroupId: 'a' },
      { sets: 3, execSecondsPerSet: 1, restSec: 1, supersetGroupId: 'a' },
      { sets: 3, execSecondsPerSet: 1, restSec: 1 },
      { sets: 3, execSecondsPerSet: 1, restSec: 1, supersetGroupId: 'a' },
    ]
    expect(groupIntoBlocks(items).map((b) => b.length)).toEqual([2, 1, 1])
  })
})

describe('seed templates match the plan doc', () => {
  it('Push = 60 min', () => {
    expect(estimateTemplateSeconds(template('push').items)).toBe(60 * 60)
  })

  it('Pull = 71.5 min', () => {
    expect(estimateTemplateSeconds(template('pull').items)).toBe(71.5 * 60)
  })

  it('Pull with the doc "folgas" (1min30 on pull down and remada baixa) saves 3 min', () => {
    const items = template('pull').items.map((i) =>
      ['remada-baixa', 'pulldown-bracos-estendidos'].includes(i.exerciseId) ? { ...i, restSec: 90 } : i,
    )
    expect(estimateTemplateSeconds(items)).toBe(68.5 * 60)
  })

  it('Pull without the superset is 76 min (doc says 77.5: it assumed 2 min rest on one of them)', () => {
    const items = template('pull').items.map((i) => ({ ...i, supersetGroupId: undefined }))
    expect(estimateTemplateSeconds(items)).toBe(76 * 60)
  })
})

describe('formatMinutes', () => {
  it('uses pt-BR decimal comma', () => {
    expect(formatMinutes(4290)).toBe('71,5 min')
    expect(formatMinutes(3600)).toBe('60 min')
  })
})
