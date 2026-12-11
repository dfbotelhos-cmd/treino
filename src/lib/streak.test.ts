import { describe, expect, it } from 'vitest'
import { streaks, trainedDays, trainedInMonth } from './streak'
import { monthGrid, shiftMonth } from './calendar'
import { at, session } from './testSessions'

// Week plan Mon–Sat, Sunday is rest (day 0). 2026-12-07 is a Monday.
const rest = new Set([0])
const today = new Date(at(2026, 12, 16, 12)) // Wednesday
const days = (...isos: string[]) => new Set(isos)

describe('streaks', () => {
  it('nothing trained → 0', () => {
    expect(streaks({ trained: days(), restWeekdays: rest, today })).toEqual({ current: 0, best: 0 })
  })

  it('the Sunday rest day does not break it', () => {
    const trained = days('2026-12-10', '2026-12-11', '2026-12-12', '2026-12-14', '2026-12-15', '2026-12-16')
    expect(streaks({ trained, restWeekdays: rest, today })).toEqual({ current: 6, best: 6 })
  })

  it('today not trained yet does not break it', () => {
    const trained = days('2026-12-14', '2026-12-15')
    expect(streaks({ trained, restWeekdays: rest, today }).current).toBe(2)
  })

  it('a missed training day resets the current one but keeps the best', () => {
    const trained = days('2026-12-08', '2026-12-09', '2026-12-10', '2026-12-15') // missed Fri 11
    expect(streaks({ trained, restWeekdays: rest, today })).toEqual({ current: 1, best: 3 })
  })

  it('yesterday missed → current 0', () => {
    expect(streaks({ trained: days('2026-12-14'), restWeekdays: rest, today }).current).toBe(0)
  })

  it('training on a rest day counts', () => {
    const trained = days('2026-12-12', '2026-12-13', '2026-12-14')
    expect(streaks({ trained, restWeekdays: rest, today: new Date(at(2026, 12, 14, 20)) }).current).toBe(3)
  })
})

describe('trained days', () => {
  it('two workouts on the same day are one day; unfinished sessions do not count', () => {
    const list = [
      session('a', at(2026, 12, 7, 7), {}),
      session('b', at(2026, 12, 7, 18), {}),
      session('c', at(2026, 12, 8), {}, { status: 'abandoned' }),
    ]
    expect([...trainedDays(list)]).toEqual(['2026-12-07'])
  })

  it('counts a month', () => {
    expect(trainedInMonth(days('2026-11-30', '2026-12-01', '2026-12-31', '2027-01-01'), 2026, 11)).toBe(2)
  })
})

describe('monthGrid (Monday first)', () => {
  it('December 2026 starts on a Tuesday and has 5 weeks', () => {
    const grid = monthGrid(2026, 11)
    expect(grid).toHaveLength(5)
    expect(grid[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
    expect(grid[4]).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null])
  })

  it('February 2027 has 28 days', () => {
    const cells = monthGrid(2027, 1).flat().filter(Boolean)
    expect(cells).toHaveLength(28)
    expect(cells.at(-1)).toBe('2027-02-28')
  })

  it('shiftMonth crosses the year', () => {
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 })
    expect(shiftMonth(2027, 0, -1)).toEqual({ year: 2026, month: 11 })
  })
})
