import { describe, expect, it } from 'vitest'
import { formatBodyKg, formatSignedKg, goalKgAt, weeklyPaceKg, withMovingAverage } from './bodyWeight'

const goal = { startDate: '2026-12-01', startKg: 57, targetDate: '2027-07-01', targetKg: 64 }

describe('moving average (last 28 days)', () => {
  it('averages the weigh-ins of the 4 weeks ending on each date; input order does not matter', () => {
    const points = withMovingAverage([
      { date: '2026-12-15', kg: 57.6 },
      { date: '2026-12-01', kg: 57 },
      { date: '2026-12-08', kg: 57.2 },
      { date: '2026-12-29', kg: 58 },
    ])
    expect(points.map((p) => p.date)).toEqual(['2026-12-01', '2026-12-08', '2026-12-15', '2026-12-29'])
    expect(points[0]?.avgKg).toBe(57)
    expect(points[2]?.avgKg).toBe(57.27)
    // 2026-12-29: window starts 12-02, so 12-01 is out
    expect(points[3]?.avgKg).toBe(57.6)
  })
})

describe('goal line (+1 kg/month from 57 to 64 kg)', () => {
  it('is linear between start and target and flat outside', () => {
    expect(goalKgAt(goal, '2026-11-20')).toBe(57)
    expect(goalKgAt(goal, '2026-12-01')).toBe(57)
    expect(goalKgAt(goal, '2027-07-01')).toBe(64)
    expect(goalKgAt(goal, '2027-09-01')).toBe(64)
    // 2027-04-01 = 121 of 212 days → 57 + 7 × 121/212
    expect(goalKgAt(goal, '2027-04-01')).toBe(61)
  })
})

describe('weekly pace', () => {
  it('null with one weigh-in or less than 2 weeks of data', () => {
    expect(weeklyPaceKg([])).toBeNull()
    expect(weeklyPaceKg([{ date: '2026-12-01', kg: 57 }])).toBeNull()
    expect(weeklyPaceKg([{ date: '2026-12-01', kg: 57 }, { date: '2026-12-08', kg: 57.3 }])).toBeNull()
  })

  it('slope of the last 4 weeks in kg/week, ignoring older weigh-ins', () => {
    const entries = [
      { date: '2026-10-01', kg: 50 }, // too old: outside the window
      { date: '2026-12-01', kg: 57 },
      { date: '2026-12-08', kg: 57.25 },
      { date: '2026-12-15', kg: 57.5 },
      { date: '2026-12-22', kg: 57.75 },
      { date: '2026-12-29', kg: 58 },
    ]
    expect(weeklyPaceKg(entries)).toBe(0.25)
  })

  it('one heavy day moves the slope less than a straight before/after difference', () => {
    const pace = weeklyPaceKg([
      { date: '2026-12-01', kg: 57 },
      { date: '2026-12-08', kg: 57.2 },
      { date: '2026-12-15', kg: 57.4 },
      { date: '2026-12-22', kg: 58.6 },
    ])
    expect(pace).not.toBeNull()
    expect(pace).toBeLessThan((58.6 - 57) / 3)
  })
})

describe('format', () => {
  it('body weight with one decimal and signed deltas', () => {
    expect(formatBodyKg(57.35)).toBe('57,4 kg')
    expect(formatBodyKg(57)).toBe('57,0 kg')
    expect(formatSignedKg(0.25)).toBe('+0,25 kg')
    expect(formatSignedKg(-0.1)).toBe('−0,1 kg')
    expect(formatSignedKg(0)).toBe('0 kg')
  })
})
