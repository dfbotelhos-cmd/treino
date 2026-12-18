import { describe, expect, it } from 'vitest'
import { checkNames, checkTrainingDays, cleanNames, presetForDays, SPLIT_PRESETS, weekInTurns } from './builder'

describe('presetForDays', () => {
  it('whole body with few days, split as the days grow', () => {
    expect(presetForDays(2)).toBe('full')
    expect(presetForDays(3)).toBe('full')
    expect(presetForDays(4)).toBe('ul')
    expect(presetForDays(5)).toBe('ppl')
    expect(presetForDays(6)).toBe('ppl')
  })

  it('every suggestion is one of the presets', () => {
    for (const n of [1, 2, 3, 4, 5, 6, 7]) expect(SPLIT_PRESETS.map((p) => p.id)).toContain(presetForDays(n))
  })
})

describe('weekInTurns', () => {
  it('puts the fichas in turns over the training days, Monday first', () => {
    const week = weekInTurns([1, 2, 3, 4, 5, 6], ['push', 'pull', 'legs'])
    expect(week.map((d) => d.templateId)).toEqual([null, 'push', 'pull', 'legs', 'push', 'pull', 'legs'])
  })

  it('Sunday counts as the last day of the week', () => {
    const week = weekInTurns([0, 1, 3], ['a', 'b'])
    expect(week.find((d) => d.day === 1)?.templateId).toBe('a')
    expect(week.find((d) => d.day === 3)?.templateId).toBe('b')
    expect(week.find((d) => d.day === 0)?.templateId).toBe('a')
    expect(week.find((d) => d.day === 2)?.templateId).toBeNull()
  })

  it('always returns the 7 days; no fichas = all rest', () => {
    const week = weekInTurns([1, 3, 5], [])
    expect(week).toHaveLength(7)
    expect(week.every((d) => d.templateId === null)).toBe(true)
  })
})

describe('names', () => {
  it('cleans spaces and drops empty names', () => {
    expect(cleanNames(['  Push ', '', 'Treino   B', '   '])).toEqual(['Push', 'Treino B'])
  })

  it('needs at least one name, no repeats, not too long', () => {
    expect(checkNames(['', ' '])).toMatch(/pelo menos 1/)
    expect(checkNames(['Push', 'push '])).toMatch(/mesmo nome/)
    expect(checkNames(['x'.repeat(31)])).toMatch(/até 30/)
    expect(checkNames(Array.from({ length: 8 }, (_, i) => `T${i}`))).toMatch(/No máximo 7/)
    expect(checkNames(['Push', 'Pull', 'Pernas'])).toBeNull()
  })

  it('needs at least one training day', () => {
    expect(checkTrainingDays([])).toMatch(/pelo menos 1/)
    expect(checkTrainingDays([2])).toBeNull()
  })
})
