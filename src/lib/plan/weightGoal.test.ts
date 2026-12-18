import { describe, expect, it } from 'vitest'
import { minHealthyKg, targetDate, weeklyPaceKg } from './weightGoal'

describe('weight goal', () => {
  it('dates the target at a healthy pace', () => {
    const start = new Date(2026, 11, 11)
    expect(targetDate(start, 57, 64, 'gain', 16)).toBe('2027-06-25') // 7 kg at 0,25 kg/week = 28 weeks
    expect(targetDate(start, 80, 75, 'lose', 30)).toBe('2027-02-19') // 5 kg at 0,5 kg/week = 10 weeks
    expect(minHealthyKg(168)).toBe(52.5)
  })

  it('loses slower under 18', () => {
    expect(weeklyPaceKg('lose', 16)).toBe(0.25)
    expect(weeklyPaceKg('lose', 30)).toBe(0.5)
    expect(weeklyPaceKg('maintain', 30)).toBe(0)
  })
})
