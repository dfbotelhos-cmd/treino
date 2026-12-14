import { describe, expect, it } from 'vitest'
import {
  exerciseHistory,
  formatTarget,
  hitTopOfRange,
  increasedLoad,
  reducedLoad,
  suggestProgression,
  type ProgressionItem,
} from './progression'
import type { Session, SetLog } from '../types/domain'

const item: ProgressionItem = { sets: 3, repMin: 8, repMax: 12, rirMin: 1, rirMax: 2 }
const s = (weightKg: number, reps: number): SetLog => ({ weightKg, reps, doneAt: 0 })
const sets = (weightKg: number, ...reps: number[]) => reps.map((r) => s(weightKg, r))

describe('increasedLoad (+2.5%, whole increments, at least one)', () => {
  it('dumbbell 20 kg (2 kg steps) → 22 kg: smallest jump available', () => {
    expect(increasedLoad(20, 2)).toBe(22)
  })
  it('barbell 100 kg (2.5 kg) → 102.5; 200 kg → 205', () => {
    expect(increasedLoad(100, 2.5)).toBe(102.5)
    expect(increasedLoad(200, 2.5)).toBe(205)
  })
  it('machine 50 kg (5 kg) → 55; bodyweight 0 → first plate', () => {
    expect(increasedLoad(50, 5)).toBe(55)
    expect(increasedLoad(0, 2.5)).toBe(2.5)
  })
  it('keeps off-grid loads on their own track (22.5 + 2 = 24.5)', () => {
    expect(increasedLoad(22.5, 2)).toBe(24.5)
  })
  it('zero or negative increment: no change', () => {
    expect(increasedLoad(30, 0)).toBe(30)
  })
})

describe('reducedLoad (~−5%, at least one increment, never below 0)', () => {
  it('100 kg barbell → 95; 20 kg dumbbell → 18; 2 kg dumbbell → 0', () => {
    expect(reducedLoad(100, 2.5)).toBe(95)
    expect(reducedLoad(20, 2)).toBe(18)
    expect(reducedLoad(2, 2)).toBe(0)
  })
})

describe('hitTopOfRange', () => {
  it('needs every planned set at the working load with repMax or more', () => {
    expect(hitTopOfRange(sets(20, 12, 12, 12), item)).toBe(true)
    expect(hitTopOfRange(sets(20, 13, 12, 12), item)).toBe(true)
    expect(hitTopOfRange(sets(20, 12, 12, 11), item)).toBe(false)
    expect(hitTopOfRange(sets(20, 12, 12), item)).toBe(false)
    expect(hitTopOfRange([s(22, 12), s(20, 12), s(20, 12)], item)).toBe(false)
  })
})

describe('suggestProgression', () => {
  it('first time: no load, asks for the RIR target', () => {
    const r = suggestProgression([], item, 2)
    expect(r).toMatchObject({ kind: 'first', weightKg: null })
    expect(r.reason).toContain('1–2 reps na reserva')
  })

  it('first time with a load from the first questions: starts there', () => {
    const r = suggestProgression([], item, 2, { startKg: 42.5 })
    expect(r).toMatchObject({ kind: 'first', weightKg: 42.5 })
    expect(r.reason).toContain('42,5 kg, a carga que você informou')
    expect(suggestProgression([sets(20, 12, 11, 10)], item, 2, { startKg: 42.5 }).weightKg).toBe(20)
  })

  it('top of the range in every set → increase, with the reason in one sentence', () => {
    const r = suggestProgression([sets(20, 12, 12, 12)], item, 2)
    expect(r.kind).toBe('increase')
    expect(r.weightKg).toBe(22)
    expect(r.reason).toBe('Você fez 12 reps nas 3 séries com 20 kg: suba para 22 kg (o menor salto do equipamento).')
  })

  it('shows the percentage when the jump is inside 2–5%', () => {
    expect(suggestProgression([sets(100, 12, 12, 12)], item, 2.5).reason).toContain('(+2,5%)')
  })

  it('inside the range → keep the load and add reps', () => {
    const r = suggestProgression([sets(20, 12, 11, 10)], item, 2)
    expect(r).toMatchObject({ kind: 'keep', weightKg: 20 })
    expect(r.reason).toContain('+1 rep')
  })

  it('one session below the bottom → keep', () => {
    const r = suggestProgression([sets(20, 9, 8, 7), sets(18, 12, 12, 12)], item, 2)
    expect(r).toMatchObject({ kind: 'keep', weightKg: 20 })
    expect(r.reason).toContain('no último treino')
  })

  it('two sessions in a row below the bottom → reduce ~5% (or keep)', () => {
    const r = suggestProgression([sets(40, 9, 7, 6), sets(40, 8, 7, 7)], item, 2.5)
    expect(r).toMatchObject({ kind: 'decrease', weightKg: 37.5 })
    expect(r.reason).toContain('ou mantenha')
  })

  it('bodyweight (0 kg) missing twice → keep, suggests an easier variation', () => {
    const r = suggestProgression([sets(0, 5, 4, 3), sets(0, 6, 5, 4)], item, 2.5)
    expect(r).toMatchObject({ kind: 'keep', weightKg: 0 })
  })

  it('deload: same load as last time, half the sets', () => {
    const r = suggestProgression([sets(20, 12, 11, 10)], item, 2, { deload: true })
    expect(r).toMatchObject({ kind: 'deload', weightKg: 20 })
  })

  it('uses the heaviest load of the last session as the working load', () => {
    const r = suggestProgression([[s(20, 12), s(22, 9), s(22, 8)]], item, 2)
    expect(r).toMatchObject({ kind: 'keep', weightKg: 22 })
  })
})

describe('exerciseHistory', () => {
  const session = (id: string, status: Session['status'], isDeload: boolean, reps: number): Session =>
    ({
      id,
      status,
      isDeload,
      entries: [{ templateItemId: 'x', exerciseId: 'supino', note: '', sets: [s(20, reps), null] }],
    }) as unknown as Session

  it('only finished, non-deload sessions, done sets only, in the given order', () => {
    const history = [
      session('a', 'finished', false, 10),
      session('b', 'finished', true, 12),
      session('c', 'abandoned', false, 12),
      session('d', 'finished', false, 8),
    ]
    expect(exerciseHistory(history, 'supino')).toEqual([[s(20, 10)], [s(20, 8)]])
    expect(exerciseHistory(history, 'remada')).toEqual([])
  })
})

describe('formatTarget', () => {
  it('"3×8–12 com 22 kg", single rep target and no load', () => {
    expect(formatTarget(item, 22)).toBe('3×8–12 com 22 kg')
    expect(formatTarget({ sets: 2, repMin: 10, repMax: 10 }, null)).toBe('2×10')
  })
})
