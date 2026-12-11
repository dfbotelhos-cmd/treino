import { describe, expect, it } from 'vitest'
import { musclesCompete, suggestSavings } from './savings'
import { estimateTemplateSeconds } from './time'
import { seedExercises } from '../db/seed/exercises'
import { seedTemplates } from '../db/seed/templates'

const exercises = new Map(seedExercises.map((e) => [e.id, e]))
const ex = (id: string) => {
  const e = exercises.get(id)
  if (!e) throw new Error(id)
  return e
}
const template = (id: string) => {
  const t = seedTemplates.find((x) => x.id === id)
  if (!t) throw new Error(id)
  return t
}

describe('musclesCompete', () => {
  it('rear delt fly and reverse curl do not compete (the doc superset)', () => {
    expect(musclesCompete(ex('crucifixo-invertido'), ex('rosca-inversa'))).toBe(false)
  })

  it('hammer curl and reverse curl compete (biceps/forearms)', () => {
    expect(musclesCompete(ex('rosca-martelo'), ex('rosca-inversa'))).toBe(true)
  })

  it('a secondary muscle counts as competing', () => {
    // bench press works triceps as secondary
    expect(musclesCompete(ex('supino-reto'), ex('triceps-pulley'))).toBe(true)
  })
})

describe('suggestSavings', () => {
  const pull = template('pull').items
  const suggestions = suggestSavings(pull, exercises)

  it('rest of isolation exercises down to 1min30, with the minutes saved', () => {
    const scott = suggestions.find((s) => s.id === 'rest-pull-6') // rosca scott, 2min30
    expect(scott?.savedSec).toBe(3 * 60) // 3 sets × 60 s
    expect(scott?.label).toContain('2min30 → 1min30')
    const pulldown = suggestions.find((s) => s.id === 'rest-pull-4')
    expect(pulldown?.savedSec).toBe(90)
  })

  it('never suggests resting less on compounds', () => {
    expect(suggestions.find((s) => s.id === 'rest-pull-1')).toBeUndefined() // puxada alta
  })

  it('does not touch exercises already in a superset', () => {
    expect(suggestions.some((s) => s.id.includes('pull-8') || s.id.includes('pull-9'))).toBe(false)
  })

  it('superset suggestions skip competing muscles and two compounds, each exercise once', () => {
    const supersets = suggestions.filter((s) => s.kind === 'superset')
    expect(supersets.length).toBeGreaterThan(0)
    expect(supersets.length).toBeLessThanOrEqual(3)
    const members = supersets.flatMap((s) => s.id.replace('superset-', '').match(/pull-\d+/g) ?? [])
    expect(new Set(members).size).toBe(members.length)
    for (const s of supersets) {
      const [, a, b] = s.id.match(/^superset-(pull-\d+)-(pull-\d+)$/) ?? []
      const ia = pull.find((i) => i.id === a)
      const ib = pull.find((i) => i.id === b)
      if (!ia || !ib) throw new Error(s.id)
      const ea = ex(ia.exerciseId)
      const eb = ex(ib.exerciseId)
      expect(musclesCompete(ea, eb)).toBe(false)
      expect(ea.isCompound && eb.isCompound).toBe(false)
    }
  })

  it('re-creating the doc superset saves 4.5 min (with 1min30 rest on both)', () => {
    const split = pull
      .filter((i) => i.supersetGroupId)
      .map((i) => ({ ...i, supersetGroupId: undefined }))
    const s = suggestSavings(split, exercises).find((x) => x.id === 'superset-pull-8-pull-9')
    expect(s?.savedSec).toBe(270)
  })

  it('removing the extra set of lateral raises saves exec + rest', () => {
    const s = suggestSavings(template('push').items, exercises).find((x) => x.kind === 'extraSet')
    expect(s?.savedSec).toBe(30 + 90)
    expect(s?.label).toContain('4 → 3')
  })

  it('applying a suggestion saves exactly what it says, and the list is sorted', () => {
    const base = estimateTemplateSeconds(pull)
    for (const s of suggestions) {
      expect(base - estimateTemplateSeconds(s.apply(pull))).toBe(s.savedSec)
    }
    const saved = suggestions.map((s) => s.savedSec)
    expect(saved).toEqual([...saved].sort((a, b) => b - a))
  })
})
