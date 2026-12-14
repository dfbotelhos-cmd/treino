import { describe, expect, it } from 'vitest'
import { seedExercises as library } from '../../db/seed/exercises'
import { sampleAnswers } from '../../test/answers'
import { answerText } from './answerText'
import {
  activeQuestions,
  checkDays,
  checkNumber,
  completeAnswers,
  exerciseChoices,
  firstPending,
  foodChoices,
  loadLifts,
  parseNumber,
  QUESTIONS,
  type Question,
} from './questions'

const q = (id: string) => QUESTIONS.find((x) => x.id === id) as Question
const numberQ = (id: string) => q(id) as Extract<Question, { kind: 'number' }>

describe('first questions', () => {
  it('skips the target weight when maintaining, and loads for people who never trained', () => {
    const ids = (d: object) => activeQuestions(d).map((x) => x.id)
    expect(ids({ goal: 'gain', experience: 'beginner' })).toContain('target')
    expect(ids({ goal: 'maintain' })).not.toContain('target')
    expect(ids({ experience: 'none' })).not.toContain('loads')
  })

  it('reads numbers typed the Brazilian way', () => {
    expect(parseNumber('57,5')).toBe(57.5)
    expect(parseNumber(' 168 ')).toBe(168)
    expect(parseNumber('')).toBeNull()
    expect(parseNumber('abc')).toBeNull()
  })

  it('checks ages, heights and weights', () => {
    expect(checkNumber(numberQ('age'), 12, {})).toBe('O app monta planos a partir de 13 anos.')
    expect(checkNumber(numberQ('age'), 16.5, {})).toBe('Use um número inteiro.')
    expect(checkNumber(numberQ('age'), 16, {})).toBeNull()
    expect(checkNumber(numberQ('height'), 300, {})).toBe('Digite um valor entre 120 e 220 cm.')
    expect(checkNumber(numberQ('weight'), 57.5, {})).toBeNull()
    expect(checkNumber(numberQ('weight'), null, {})).toBe('Digite só o número.')
  })

  it('the target must go the way of the goal and stay healthy', () => {
    const target = numberQ('target')
    expect(checkNumber(target, 55, { goal: 'gain', weightKg: 57 })).toMatch(/maior que o peso de hoje \(57 kg\)/)
    expect(checkNumber(target, 60, { goal: 'lose', weightKg: 57 })).toMatch(/menor que o peso de hoje/)
    expect(checkNumber(target, 50, { goal: 'lose', weightKg: 57, heightCm: 168 })).toMatch(/mínimo é 52,5 kg/)
    expect(checkNumber(target, 95, { goal: 'gain', weightKg: 57 })).toMatch(/até 30 kg/)
    expect(checkNumber(target, 64, { goal: 'gain', weightKg: 57 })).toBeNull()
  })

  it('needs 2 to 6 training days', () => {
    expect(checkDays([1])).toMatch(/pelo menos 2/)
    expect(checkDays([0, 1, 2, 3, 4, 5, 6])).toMatch(/no máximo 6/)
    expect(checkDays([1, 3, 5])).toBeNull()
  })

  it('goes back to an answer that a later change made wrong', () => {
    const all = { ...sampleAnswers(), loads: {} }
    expect(firstPending(all)).toBe(-1)
    // Switching from "ganhar" to "perder" makes the target (75 kg, above 70) invalid.
    const changed = { ...all, goal: 'lose' as const }
    expect(activeQuestions(changed)[firstPending(changed)]?.id).toBe('target')
    expect(activeQuestions({})[firstPending({})]?.id).toBe('age')
  })

  it('fills the optional answers and uses the weight as the target when maintaining', () => {
    const draft: Partial<ReturnType<typeof sampleAnswers>> = sampleAnswers({ goal: 'maintain' })
    delete draft.favoriteExerciseIds
    delete draft.loads
    delete draft.targetKg
    expect(completeAnswers(draft)).toMatchObject({ targetKg: 70, loads: {}, favoriteExerciseIds: [] })
    expect(completeAnswers({ age: 20 })).toBeNull()
  })

  it('offers only exercises that fit the equipment and the pains', () => {
    const groups = exerciseChoices(library, { equipment: ['dumbbell'], injuries: ['shoulder'] }, 'favoriteExerciseIds')
    const ids = groups.flatMap((g) => g.exercises.map((e) => e.id))
    expect(ids).toContain('supino-inclinado-halteres')
    expect(ids).not.toContain('desenvolvimento-halteres') // blocked by the shoulder
    expect(ids).not.toContain('supino-reto') // barbell
    // A favorite can't also be avoided.
    const avoid = exerciseChoices(library, { equipment: ['dumbbell'], favoriteExerciseIds: ['rosca-martelo'] }, 'avoidExerciseIds')
    expect(avoid.flatMap((g) => g.exercises.map((e) => e.id))).not.toContain('rosca-martelo')
  })

  it('asks loads only for lifts the person will do', () => {
    const all = sampleAnswers()
    expect(loadLifts(library, all).map((e) => e.id)).toEqual(['supino-reto', 'agachamento-livre', 'puxada-alta', 'leg-press-45'])
    expect(loadLifts(library, { ...all, injuries: ['knee'], avoidExerciseIds: ['puxada-alta'] }).map((e) => e.id)).toEqual([
      'supino-reto',
      'leg-press-45',
    ])
  })

  it('hides foods with the allergens and outside the diet style', () => {
    const names = foodChoices({ allergies: ['milk'], dietStyle: 'vegetarian' }, 'likedFoodIds').flatMap((g) => g.foods.map((f) => f.id))
    expect(names).toContain('ovo')
    expect(names.some((id) => ['iogurte', 'queijo-minas', 'mussarela'].includes(id))).toBe(false)
    expect(names).not.toContain('frango')
    // Foods marked "não como" don't come back as favorites.
    expect(foodChoices({ dislikedFoodIds: ['ovo'] }, 'likedFoodIds').flatMap((g) => g.foods.map((f) => f.id))).not.toContain('ovo')
  })

  it('writes the answers as chat bubbles', () => {
    const d = sampleAnswers({ weightKg: 57.5, days: [0, 1, 3], injuries: [], loads: { 'supino-reto': 40 } })
    expect(answerText(q('weight'), d, library)).toBe('57,5 kg')
    expect(answerText(q('days'), d, library)).toBe('Seg, Qua, Dom')
    expect(answerText(q('injuries'), d, library)).toBe('Nenhuma')
    expect(answerText(q('equipment'), d, library)).toBe('Academia completa')
    expect(answerText(q('loads'), d, library)).toBe('Supino reto: 40 kg')
  })
})
