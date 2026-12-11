import { describe, expect, it } from 'vitest'
import { deloadSets, deloadStatus } from './deload'
import { mondayOf, toIsoDate, weekStartIso, weeksBetween } from './dates'

// Local dates: month is 0-based. 2026-12-07 is a Monday.
const at = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h)

describe('weeks', () => {
  it('mondayOf: Monday stays, Sunday goes back 6 days', () => {
    expect(toIsoDate(mondayOf(at(2026, 12, 7)))).toBe('2026-12-07')
    expect(toIsoDate(mondayOf(at(2026, 12, 13, 23)))).toBe('2026-12-07')
    expect(toIsoDate(mondayOf(at(2026, 12, 14, 0)))).toBe('2026-12-14')
  })
  it('weeksBetween across months and years', () => {
    expect(weeksBetween('2026-12-07', '2027-01-04')).toBe(4)
    expect(weeksBetween('2026-12-07', '2026-12-07')).toBe(0)
  })
})

describe('deloadStatus (every 6 weeks)', () => {
  const firstSessionAt = at(2026, 12, 9).getTime() // week of 2026-12-07

  it('nothing trained yet → none', () => {
    expect(deloadStatus({ now: at(2026, 12, 9), everyWeeks: 6 })).toEqual({ state: 'none', week: 0, everyWeeks: 6 })
  })

  it('weeks 1–6 of training → none, with the week number', () => {
    expect(deloadStatus({ now: at(2026, 12, 9), everyWeeks: 6, firstSessionAt }).week).toBe(1)
    const week6 = deloadStatus({ now: at(2027, 1, 13), everyWeeks: 6, firstSessionAt })
    expect(week6).toEqual({ state: 'none', week: 6, everyWeeks: 6 })
  })

  it('week 7 → due (after 6 full weeks)', () => {
    const r = deloadStatus({ now: at(2027, 1, 18), everyWeeks: 6, firstSessionAt })
    expect(r).toEqual({ state: 'due', week: 7, everyWeeks: 6 })
  })

  it('applied this week → active; the next week starts a new cycle at week 1', () => {
    const lastDeloadWeekStart = '2027-01-18'
    expect(deloadStatus({ now: at(2027, 1, 20), everyWeeks: 6, firstSessionAt, lastDeloadWeekStart }).state).toBe(
      'active',
    )
    const next = deloadStatus({ now: at(2027, 1, 25), everyWeeks: 6, firstSessionAt, lastDeloadWeekStart })
    expect(next).toEqual({ state: 'none', week: 1, everyWeeks: 6 })
  })

  it('a different setting (8 weeks) moves the due week', () => {
    expect(deloadStatus({ now: at(2027, 1, 18), everyWeeks: 8, firstSessionAt }).state).toBe('none')
    expect(deloadStatus({ now: at(2027, 2, 1), everyWeeks: 8, firstSessionAt }).state).toBe('due')
  })

  it('weekStartIso is the key stored when a deload is applied', () => {
    expect(weekStartIso(at(2027, 1, 20))).toBe('2027-01-18')
  })
})

describe('deloadSets', () => {
  it('half, rounded up, at least 1', () => {
    expect([1, 2, 3, 4, 5].map(deloadSets)).toEqual([1, 1, 2, 2, 3])
  })
})
