import type { Experience, Goal, OnboardingAnswers } from '../../types/plan'
import { WEEKDAY_SHORT } from '../../lib/labels'
import { minHealthyKg } from '../../lib/plan/weightGoal'

/* The scripted questions of the first-run bot: text, kind of answer, options and checks. Works offline. */

export type Draft = Partial<OnboardingAnswers>
export interface Option<T> {
  value: T
  label: string
}

type NumberField = 'age' | 'heightCm' | 'weightKg' | 'targetKg'
type ChoiceField = 'goal' | 'experience'

export type Question = { id: string; text: (d: Draft) => string; hint?: string; skip?: (d: Draft) => boolean } & (
  | { kind: 'number'; field: NumberField; unit: string; min: number; max: number; decimals: boolean }
  | { kind: 'choice'; field: ChoiceField; options: Option<string>[] }
  | { kind: 'days' }
)

export const GOALS: Option<Goal>[] = [
  { value: 'gain', label: 'Ganhar massa muscular' },
  { value: 'maintain', label: 'Manter o peso e definir' },
  { value: 'lose', label: 'Perder gordura' },
]
export const EXPERIENCE: Option<Experience>[] = [
  { value: 'none', label: 'Nunca treinei' },
  { value: 'beginner', label: 'Menos de 6 meses' },
  { value: 'intermediate', label: '6 meses a 2 anos' },
  { value: 'advanced', label: 'Mais de 2 anos' },
]

/** Monday first, as people read a week. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]
export const dayLabel = (d: number) => WEEKDAY_SHORT[d] ?? ''

export const QUESTIONS: Question[] = [
  { id: 'age', kind: 'number', field: 'age', unit: 'anos', min: 13, max: 90, decimals: false, text: () => 'Primeiro: quantos anos você tem?' },
  { id: 'weight', kind: 'number', field: 'weightKg', unit: 'kg', min: 30, max: 250, decimals: true, text: () => 'Qual é o seu peso hoje?' },
  { id: 'goal', kind: 'choice', field: 'goal', options: GOALS, text: () => 'Qual é o seu objetivo principal?' },
  {
    // Only to keep a weight-loss target in the healthy range (BMI 18.5).
    id: 'height',
    kind: 'number',
    field: 'heightCm',
    unit: 'cm',
    min: 120,
    max: 220,
    decimals: false,
    skip: (d) => d.goal !== 'lose',
    text: () => 'Qual a sua altura?',
    hint: 'Serve para a sua meta ficar numa faixa saudável.',
  },
  {
    id: 'target',
    kind: 'number',
    field: 'targetKg',
    unit: 'kg',
    min: 30,
    max: 250,
    decimals: true,
    skip: (d) => d.goal === 'maintain',
    text: (d) => (d.goal === 'lose' ? 'Até quanto você quer chegar?' : 'Quanto você quer pesar?'),
    hint: 'Vira a linha da meta no gráfico do seu peso.',
  },
  { id: 'experience', kind: 'choice', field: 'experience', options: EXPERIENCE, text: () => 'Há quanto tempo você faz musculação?' },
  { id: 'days', kind: 'days', text: () => 'Em quais dias você treina?', hint: 'De 2 a 6 dias.' },
]

/** Questions that apply to these answers (some depend on earlier ones). */
export function activeQuestions(d: Draft): Question[] {
  return QUESTIONS.filter((q) => !q.skip?.(d))
}

/** The answer still fits (a later change, like the goal, can make an earlier one wrong). */
export function isAnswered(q: Question, d: Draft): boolean {
  switch (q.kind) {
    case 'number':
      return d[q.field] !== undefined && checkNumber(q, d[q.field] ?? null, d) === null
    case 'choice':
      return d[q.field] !== undefined
    case 'days':
      return d.days !== undefined && checkDays(d.days) === null
  }
}

/** Position of the first question without a valid answer, or -1 when all are answered. */
export function firstPending(d: Draft): number {
  return activeQuestions(d).findIndex((q) => !isAnswered(q, d))
}

/** "57,5" → 57.5; null when it is not a number. */
export function parseNumber(text: string): number | null {
  const n = Number(text.trim().replace(',', '.'))
  return text.trim() && Number.isFinite(n) ? n : null
}

/** pt-BR message when a typed number does not fit, else null. */
export function checkNumber(q: Extract<Question, { kind: 'number' }>, value: number | null, d: Draft): string | null {
  if (value === null) return 'Digite só o número.'
  if (!q.decimals && !Number.isInteger(value)) return 'Use um número inteiro.'
  if (q.field === 'age' && value < q.min) return 'O app é para quem tem 13 anos ou mais.'
  if (value < q.min || value > q.max) return `Digite um valor entre ${q.min} e ${q.max} ${q.unit}.`
  if (q.field === 'targetKg' && d.weightKg !== undefined) {
    const kg = (n: number) => `${String(n).replace('.', ',')} kg`
    if (d.goal === 'gain' && value <= d.weightKg) return `Para ganhar massa, a meta precisa ser maior que o peso de hoje (${kg(d.weightKg)}).`
    if (d.goal === 'lose' && value >= d.weightKg) return `Para perder gordura, a meta precisa ser menor que o peso de hoje (${kg(d.weightKg)}).`
    const min = d.heightCm ? minHealthyKg(d.heightCm) : 0
    if (d.goal === 'lose' && value < min) return `Esse peso fica abaixo da faixa saudável para a sua altura. O mínimo é ${kg(min)}.`
    if (Math.abs(value - d.weightKg) > 30) return 'Use uma meta de até 30 kg de diferença. Depois dá para ajustar.'
  }
  return null
}

export function checkDays(days: readonly number[]): string | null {
  if (days.length < 2) return 'Escolha pelo menos 2 dias.'
  if (days.length > 6) return 'Escolha no máximo 6 dias: pelo menos 1 de descanso ajuda o corpo a se recuperar.'
  return null
}

/** Every answer, or null if something is missing. Keeping the weight: the target is today's weight. */
export function completeAnswers(d: Draft): OnboardingAnswers | null {
  const { age, weightKg, goal, experience, days } = d
  if (age === undefined || weightKg === undefined || !goal || !experience || !days) return null
  const targetKg = goal === 'maintain' ? weightKg : d.targetKg
  if (targetKg === undefined) return null
  if (goal === 'lose' && d.heightCm === undefined) return null
  return { age, weightKg, goal, targetKg, experience, days, ...(goal === 'lose' ? { heightCm: d.heightCm } : {}) }
}
