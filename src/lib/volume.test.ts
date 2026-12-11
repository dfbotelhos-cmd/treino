import { describe, expect, it } from 'vitest'
import type { WorkoutTemplate } from '../types/domain'
import {
  doneSetsByMuscle,
  formatSets,
  plannedSetsByMuscle,
  sessionsInWeek,
  volumeStatus,
} from './volume'
import { at, exercise, session } from './testSessions'

const row = exercise('row', 'back', ['biceps', 'rearDelts'])
const curl = exercise('curl', 'biceps', ['forearms'])
const exercises = new Map([row, curl].map((e) => [e.id, e]))

describe('sets per muscle', () => {
  it('main muscle counts 1 per set, each secondary 0.5; undone sets do not count', () => {
    const s = session('a', at(2026, 12, 7), { row: [[40, 10], [40, 10], null], curl: [[10, 12], [10, 12]] })
    const sets = doneSetsByMuscle([s], exercises)
    expect(sets.back).toBe(2)
    expect(sets.biceps).toBe(1 + 2) // 2 rows × 0.5 + 2 curls
    expect(sets.rearDelts).toBe(1)
    expect(sets.forearms).toBe(1)
    expect(sets.chest).toBe(0)
  })

  it('an unknown (deleted) exercise is ignored', () => {
    const s = session('a', at(2026, 12, 7), { gone: [[10, 10]] })
    expect(Object.values(doneSetsByMuscle([s], exercises)).every((n) => n === 0)).toBe(true)
  })

  it('planned: every training day of the week plan, rest days add nothing', () => {
    const pull: WorkoutTemplate = {
      id: 'pull',
      name: 'Pull',
      order: 0,
      items: [
        { id: 'i1', exerciseId: 'row', sets: 3, repMin: 8, repMax: 12, restSec: 120, rirMin: 1, rirMax: 2, lastSetToFailure: false, execSecondsPerSet: 40, why: 'x', notes: '' },
        { id: 'i2', exerciseId: 'curl', sets: 3, repMin: 8, repMax: 12, restSec: 90, rirMin: 1, rirMax: 2, lastSetToFailure: false, execSecondsPerSet: 40, why: 'x', notes: '' },
      ],
    }
    const plan = [
      { day: 2, templateId: 'pull' },
      { day: 5, templateId: 'pull' },
      { day: 0, templateId: null },
    ]
    const sets = plannedSetsByMuscle(plan, new Map([['pull', pull]]), exercises)
    expect(sets.back).toBe(6)
    expect(sets.biceps).toBe(6 + 3)
  })
})

describe('sessionsInWeek (Monday → Sunday, local time)', () => {
  const mon = session('mon', at(2026, 12, 7, 6), {})
  const sunNight = session('sun', at(2026, 12, 13, 23), {})
  const nextMon = session('next', at(2026, 12, 14, 0), {})
  const open = session('open', at(2026, 12, 8), {}, { status: 'inProgress' })

  it('takes finished sessions from Monday 00:00 to Sunday 23:59', () => {
    expect(sessionsInWeek([mon, sunNight, nextMon, open], '2026-12-07').map((s) => s.id)).toEqual(['mon', 'sun'])
  })
})

describe('volumeStatus vs the 10–20 range', () => {
  it('edges are inside the range', () => {
    expect(volumeStatus(9.5)).toBe('below')
    expect(volumeStatus(10)).toBe('in')
    expect(volumeStatus(20)).toBe('in')
    expect(volumeStatus(20.5)).toBe('above')
  })
  it('formats half sets in pt-BR', () => {
    expect(formatSets(7.5)).toBe('7,5')
    expect(formatSets(12)).toBe('12')
  })
})
