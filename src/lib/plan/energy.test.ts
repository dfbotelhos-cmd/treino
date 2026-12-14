import { describe, expect, it } from 'vitest'
import { energyTargets, goalAdjustment, mifflinStJeor, minHealthyKg, targetDate } from './energy'

const base = { sex: 'male' as const, age: 25, heightCm: 175, weightKg: 70, goal: 'maintain' as const, trainingDays: 4, minutesPerWorkout: 60 }

describe('energy', () => {
  it('uses Mifflin-St Jeor (the diet doc: ~1.550 kcal for 57 kg, 1,67 m, 16 years)', () => {
    expect(Math.round(mifflinStJeor('male', 57, 167, 16))).toBe(1539)
    expect(mifflinStJeor('female', 60, 165, 30)).toBe(10 * 60 + 6.25 * 165 - 150 - 161)
  })

  it('adds daily life, training and, under 18, growth', () => {
    const adult = energyTargets(base)
    const teen = energyTargets({ ...base, age: 16 })
    expect(adult.lines.map((l) => l.label)).toEqual(['Metabolismo basal', 'Dia a dia', 'Treino', 'Gasto estimado'])
    expect(teen.lines.map((l) => l.label)).toContain('Crescimento')
    expect(teen.expenditure).toBeGreaterThan(adult.expenditure)
    expect(adult.kcal % 50).toBe(0)
  })

  it('adds 300 kcal to gain; never an aggressive deficit under 18', () => {
    expect(goalAdjustment('gain', 2500, 30)).toBe(300)
    expect(goalAdjustment('lose', 4000, 30)).toBe(-500)
    expect(goalAdjustment('lose', 2000, 30)).toBe(-300)
    expect(goalAdjustment('lose', 2500, 16)).toBe(-250)
  })

  it('splits macros: 2 g/kg protein, ~27% fat, carbs the rest', () => {
    const t = energyTargets({ ...base, goal: 'gain' })
    expect(t.proteinG).toBe(140)
    expect(Math.abs(t.fatG * 9 - t.kcal * 0.27)).toBeLessThan(45)
    expect(Math.abs(t.proteinG * 4 + t.fatG * 9 + t.carbsG * 4 - t.kcal)).toBeLessThan(25)
    expect(energyTargets({ ...base, goal: 'lose' }).proteinG).toBe(140)
  })

  it('never goes below the basal metabolism', () => {
    const t = energyTargets({ ...base, sex: 'female', weightKg: 50, heightCm: 155, goal: 'lose', trainingDays: 2, minutesPerWorkout: 45 })
    expect(t.kcal).toBeGreaterThanOrEqual(Math.round(t.bmr / 50) * 50)
  })

  it('dates the target at a healthy pace', () => {
    const start = new Date(2026, 11, 11)
    expect(targetDate(start, 57, 64, 'gain', 16)).toBe('2027-06-25') // 7 kg at 0,25 kg/week = 28 weeks
    expect(targetDate(start, 80, 75, 'lose', 30)).toBe('2027-02-19') // 5 kg at 0,5 kg/week = 10 weeks
    expect(minHealthyKg(168)).toBe(52.5)
  })
})
