import { describe, expect, it } from 'vitest'
import { sampleAnswers } from '../../test/answers'
import { answerText } from './answerText'
import {
  activeQuestions,
  checkDays,
  checkNumber,
  completeAnswers,
  firstPending,
  parseNumber,
  QUESTIONS,
  type Question,
} from './questions'

const q = (id: string) => QUESTIONS.find((x) => x.id === id) as Question
const numberQ = (id: string) => q(id) as Extract<Question, { kind: 'number' }>
const ids = (d: object) => activeQuestions(d).map((x) => x.id)

describe('first questions', () => {
  it('only asks about the person and the week: no workout is built from them', () => {
    expect(ids({ goal: 'gain' })).toEqual(['age', 'weight', 'goal', 'target', 'experience', 'days'])
  })

  it('skips the target when maintaining; asks the height only to lose weight', () => {
    expect(ids({ goal: 'maintain' })).not.toContain('target')
    expect(ids({ goal: 'maintain' })).not.toContain('height')
    expect(ids({ goal: 'lose' })).toEqual(['age', 'weight', 'goal', 'height', 'target', 'experience', 'days'])
  })

  it('reads numbers typed the Brazilian way', () => {
    expect(parseNumber('57,5')).toBe(57.5)
    expect(parseNumber(' 168 ')).toBe(168)
    expect(parseNumber('')).toBeNull()
    expect(parseNumber('abc')).toBeNull()
  })

  it('checks ages, heights and weights', () => {
    expect(checkNumber(numberQ('age'), 12, {})).toBe('O app é para quem tem 13 anos ou mais.')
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
    const all = sampleAnswers()
    expect(firstPending(all)).toBe(-1)
    // Switching from "ganhar" to "perder" asks the height, and the target (75 kg, above 70) is now wrong.
    const changed = { ...all, goal: 'lose' as const }
    expect(activeQuestions(changed)[firstPending(changed)]?.id).toBe('height')
    expect(activeQuestions({ ...changed, heightCm: 175 })[firstPending({ ...changed, heightCm: 175 })]?.id).toBe('target')
    expect(activeQuestions({})[firstPending({})]?.id).toBe('age')
  })

  it('keeps only the current answers; the weight is the target when maintaining', () => {
    // Answers saved by an older version have more fields (diet, equipment…): they are dropped.
    const old = { ...sampleAnswers({ goal: 'maintain' }), heightCm: 175, minutesPerWorkout: 90, loads: {} }
    delete (old as Partial<typeof old>).targetKg
    expect(completeAnswers(old)).toEqual({ age: 25, weightKg: 70, goal: 'maintain', targetKg: 70, experience: 'intermediate', days: [1, 2, 3, 4, 5] })
    expect(completeAnswers({ ...sampleAnswers({ goal: 'lose', targetKg: 65 }) })).toBeNull() // height missing
    expect(completeAnswers({ ...sampleAnswers({ goal: 'lose', targetKg: 65 }), heightCm: 175 })).toMatchObject({ heightCm: 175 })
    expect(completeAnswers({ age: 20 })).toBeNull()
  })

  it('writes the answers as chat bubbles', () => {
    const d = sampleAnswers({ weightKg: 57.5, days: [0, 1, 3] })
    expect(answerText(q('weight'), d)).toBe('57,5 kg')
    expect(answerText(q('days'), d)).toBe('Seg, Qua, Dom')
    expect(answerText(q('goal'), d)).toBe('Ganhar massa muscular')
    expect(answerText(q('target'), { ...d, goal: 'maintain' })).toBe('57,5 kg')
  })
})
