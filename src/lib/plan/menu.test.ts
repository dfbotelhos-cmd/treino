import { describe, expect, it } from 'vitest'
import { seedExercises } from '../../db/seed/exercises'
import { sampleAnswers } from '../../test/answers'
import type { OnboardingAnswers } from '../../types/plan'
import { buildPlan } from './buildPlan'
import { FOOD_BY_ID, FOODS, portionText } from './foods'
import { mealSlots } from './meals'

const now = new Date(2026, 11, 11)
const plan = (over: Partial<OnboardingAnswers> = {}) => buildPlan(sampleAnswers(over), seedExercises, now)
const foodIds = (p: ReturnType<typeof plan>) => p.diet.meals.flatMap((m) => m.items.map((i) => i.foodId))

describe('food table', () => {
  it('has the TACO values for every food and sane portions', () => {
    for (const f of FOODS) {
      expect(f.kcal).toBeGreaterThan(0)
      expect(f.min).toBeLessThanOrEqual(f.max)
      // Energy close to 4/4/9 kcal per gram of protein, carbs, fat (TACO uses specific factors, so a wide margin).
      const atwater = f.protein * 4 + f.carbs * 4 + f.fat * 9
      expect(Math.abs(atwater - f.kcal)).toBeLessThan(Math.max(5, f.kcal * 0.25))
    }
    expect(FOOD_BY_ID.get('arroz')).toMatchObject({ taco: 'Arroz, tipo 1, cozido', kcal: 128, protein: 2.5 })
  })

  it('writes portions in household units when the food is counted', () => {
    expect(portionText(FOOD_BY_ID.get('pao-frances')!, 100)).toBe('2 pães franceses (100 g)')
    expect(portionText(FOOD_BY_ID.get('ovo')!, 50)).toBe('1 ovo cozido (50 g)')
    expect(portionText(FOOD_BY_ID.get('arroz')!, 150)).toBe('150 g de arroz branco')
  })
})

describe('meal slots', () => {
  it('marks the meals around training', () => {
    expect(mealSlots(5, 'morning').filter((s) => s.workout).map((s) => [s.id, s.workout])).toEqual([['cafe', 'pre'], ['almoco', 'post']])
    expect(mealSlots(6, 'evening').filter((s) => s.workout).map((s) => s.id)).toEqual(['lanche-tarde', 'jantar'])
    expect(mealSlots(3, 'afternoon').map((s) => s.share).reduce((a, b) => a + b)).toBeCloseTo(1)
  })
})

describe('buildMenu', () => {
  it('lands close to the calories and reaches the protein', () => {
    for (const over of [{}, { mealsPerDay: 3 }, { mealsPerDay: 6 }, { goal: 'lose' as const, targetKg: 65, weightKg: 80 }, { sex: 'female' as const, weightKg: 55, heightCm: 160, targetKg: 58 }]) {
      const p = plan(over)
      const kcal = p.diet.meals.reduce((s, m) => s + m.kcal, 0)
      const protein = p.diet.meals.reduce((s, m) => s + m.proteinG, 0)
      expect(Math.abs(kcal - p.energy.kcal) / p.energy.kcal).toBeLessThan(0.08)
      expect(protein).toBeGreaterThanOrEqual(p.energy.proteinG * 0.9)
      expect(p.diet.meals).toHaveLength(over.mealsPerDay ?? 5)
    }
  })

  it('never includes an allergen, a disliked food or a food outside the diet style', () => {
    const p = plan({ allergies: ['milk', 'egg', 'gluten'], dislikedFoodIds: ['frango'], dietStyle: 'noRedMeat' })
    for (const id of foodIds(p)) {
      const food = FOOD_BY_ID.get(id)!
      expect(food.allergens.filter((a) => ['milk', 'egg', 'gluten'].includes(a))).toEqual([])
      expect(food.animal).not.toBe('redMeat')
      expect(id).not.toBe('frango')
    }
    expect(p.diet.avoidTerms).toEqual(expect.arrayContaining(['leite', 'ovo', 'pão', 'frango']))
    expect(p.diet.notes[0]).toMatch(/Alergias marcadas: leite \/ lactose, ovo, glúten/)
  })

  it('vegan: no animal food; warns when protein falls short', () => {
    const p = plan({ dietStyle: 'vegan' })
    expect(foodIds(p).every((id) => !FOOD_BY_ID.get(id)?.animal)).toBe(true)
    expect(foodIds(p)).not.toContain('mel')
    const protein = p.diet.meals.reduce((s, m) => s + m.proteinG, 0)
    expect(p.diet.notes).toContain(
      `Com as restrições escolhidas, o cardápio chega a ~${protein} g de proteína (meta: ${p.energy.proteinG} g). Um nutricionista pode indicar outras fontes.`,
    )
  })

  it('says how much is missing when a big target does not fit in few meals', () => {
    const p = plan({ weightKg: 90, heightCm: 185, targetKg: 95, mealsPerDay: 3, dietStyle: 'vegetarian' })
    expect(p.diet.notes.find((n) => n.startsWith('Com 3 refeições não coube tudo'))).toMatch(
      /soma ~[\d.]+ kcal \(meta: 3\.100\)\. Escolher mais refeições por dia resolve\./,
    )
    expect(plan().diet.notes.some((n) => n.includes('não coube tudo'))).toBe(false)
  })

  it('puts liked foods first and varies lunch and dinner', () => {
    const p = plan({ likedFoodIds: ['patinho'] })
    const lunch = p.diet.meals.find((m) => m.id === 'almoco')!
    const dinner = p.diet.meals.find((m) => m.id === 'jantar')!
    expect(lunch.items.map((i) => i.foodId)).toContain('patinho')
    expect(dinner.items.map((i) => i.foodId)).not.toContain('patinho')
  })

  it('adds the under-18 note and keeps supplements out', () => {
    const p = plan({ age: 16 })
    expect(p.diet.notes.join(' ')).toMatch(/menos de 18 anos/)
    expect(FOODS.some((f) => /whey|creatina|suplemento/i.test(f.name))).toBe(false)
  })

  it('offers equivalent swaps from allowed foods', () => {
    const p = plan({ dietStyle: 'vegetarian' })
    expect(p.diet.swaps.length).toBeGreaterThan(0)
    expect(p.diet.swaps.flat().join(' ')).not.toMatch(/frango|patinho|merluza/)
  })
})
