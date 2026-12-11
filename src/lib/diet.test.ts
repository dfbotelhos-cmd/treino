import { describe, expect, it } from 'vitest'
import { avoidFoods, meals } from '../db/seed/diet'
import { dayTotals, findAvoided, markAvoided, needsLabelCheck, share } from './diet'

describe('dayTotals', () => {
  it('sums only the meals marked as done', () => {
    expect(dayTotals(meals, [])).toEqual({ kcal: 0, proteinG: 0, done: 0 })
    expect(dayTotals(meals, ['breakfast', 'lunch'])).toEqual({ kcal: 630 + 700, proteinG: 26 + 42, done: 2 })
    expect(dayTotals(meals, ['gone'])).toEqual({ kcal: 0, proteinG: 0, done: 0 })
  })

  it('the full menu from the doc: 3.145 kcal and 158 g', () => {
    const all = dayTotals(meals, meals.map((m) => m.id))
    expect(all).toEqual({ kcal: 3145, proteinG: 158, done: 6 })
  })
})

describe('vitamin C filter', () => {
  it('finds foods from the avoid list ignoring case and accents', () => {
    expect(findAvoided('Suco de LARANJA com limao', avoidFoods)).toEqual(['laranja', 'limão'])
    expect(findAvoided('Salada com brocolis e pimentao', avoidFoods)).toEqual(['brócolis', 'pimentão'])
  })

  it('whole words only, plurals accepted', () => {
    expect(findAvoided('morangos e mangas', avoidFoods)).toEqual(['morango', 'manga'])
    expect(findAvoided('mamãe fez arroz', avoidFoods)).toEqual([])
    expect(findAvoided('cajuína', avoidFoods)).toEqual([])
  })

  it('the menu of the doc has nothing from the avoid list', () => {
    for (const meal of meals) expect(findAvoided(meal.description, avoidFoods)).toEqual([])
  })

  it('marks the exact original text so it can be shown in red', () => {
    expect(markAvoided('2 fatias de abacaxi e 1 maçã', avoidFoods)).toEqual([
      { text: '2 fatias de ' },
      { text: 'abacaxi', avoid: 'abacaxi' },
      { text: ' e 1 maçã' },
    ])
    expect(markAvoided('Suco de Limão', avoidFoods)).toEqual([{ text: 'Suco de ' }, { text: 'Limão', avoid: 'limão' }])
  })

  it('label check for granola, whey and boxed juice', () => {
    expect(needsLabelCheck('30 g granola')).toBe(true)
    expect(needsLabelCheck('Suco de caixinha de uva')).toBe(true)
    expect(needsLabelCheck('banana')).toBe(false)
  })
})

describe('share', () => {
  it('is capped between 0 and 1', () => {
    expect(share(1500, 3000)).toBe(0.5)
    expect(share(3200, 3000)).toBe(1)
    expect(share(10, 0)).toBe(0)
  })
})
