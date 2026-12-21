import type { WeekDayPlan } from '../types/domain'

/* "Monte seu treino": how to split the week, the names of the fichas and which day gets which. */

export type SplitPresetId = 'ppl' | 'abc' | 'ul' | 'ab' | 'full'

export interface SplitPreset {
  id: SplitPresetId
  label: string
  names: string[]
  goodFor: string
}

export const SPLIT_PRESETS: SplitPreset[] = [
  { id: 'ppl', label: 'Push / Pull / Pernas', names: ['Push', 'Pull', 'Pernas'], goodFor: 'Empurrar, puxar e pernas. Bom para 3 ou 6 dias.' },
  { id: 'abc', label: 'A / B / C', names: ['Treino A', 'Treino B', 'Treino C'], goodFor: 'Três treinos que se revezam. Bom para 3 ou 6 dias.' },
  { id: 'ul', label: 'Superior / Inferior', names: ['Superior', 'Inferior'], goodFor: 'Parte de cima e pernas. Bom para 2 ou 4 dias.' },
  { id: 'ab', label: 'A / B', names: ['Treino A', 'Treino B'], goodFor: 'Dois treinos que se revezam. Bom para 2 ou 4 dias.' },
  { id: 'full', label: 'Corpo todo', names: ['Corpo todo'], goodFor: 'O corpo inteiro em cada treino. Bom para 2 ou 3 dias.' },
]

export type Versions = 1 | 2

/**
 * Two versions of each workout (different exercises), A and B in turns:
 * Push, Pull, Pernas → Push A, Pull A, Pernas A, Push B, Pull B, Pernas B.
 * Names that already end in a letter get a number: Treino A → Treino A1, Treino A2.
 */
export function withVersions(names: readonly string[], versions: Versions): string[] {
  if (versions === 1) return [...names]
  return [0, 1].flatMap((v) => names.map((n) => (/\s\p{L}$/u.test(n) ? `${n}${v + 1}` : `${n} ${v ? 'B' : 'A'}`)))
}

/** The fichas that get no day in the week (more fichas than training days). */
export function namesWithoutDay(trainingDays: number, names: readonly string[]): string[] {
  return names.slice(trainingDays)
}

export const MAX_FICHAS = 7
export const MAX_NAME_LENGTH = 30

/** Each muscle about twice a week: whole body with few days, split it as the days grow. */
export function presetForDays(days: number): SplitPresetId {
  if (days <= 3) return 'full'
  if (days === 4) return 'ul'
  return 'ppl'
}

/** Monday first, as people read a week. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

/**
 * The week with the fichas in turns over the training days (Monday first); other days are rest.
 * Ex.: Push, Pull, Pernas over Mon–Sat → Push, Pull, Pernas, Push, Pull, Pernas.
 */
export function weekInTurns(trainingDays: readonly number[], templateIds: readonly string[]): WeekDayPlan[] {
  const ordered = WEEK_ORDER.filter((d) => trainingDays.includes(d))
  return [0, 1, 2, 3, 4, 5, 6].map((day) => {
    const turn = ordered.indexOf(day)
    const templateId = turn >= 0 && templateIds.length ? (templateIds[turn % templateIds.length] ?? null) : null
    return { day, templateId }
  })
}

/** Names without extra spaces; empty ones dropped. */
export function cleanNames(names: readonly string[]): string[] {
  return names.map((n) => n.trim().replace(/\s+/g, ' ')).filter(Boolean)
}

/** pt-BR problem with the names of the fichas, or null when they are fine. */
export function checkNames(names: readonly string[]): string | null {
  const clean = cleanNames(names)
  if (!clean.length) return 'Dê nome para pelo menos 1 ficha.'
  if (clean.length > MAX_FICHAS) return `No máximo ${MAX_FICHAS} fichas.`
  if (clean.some((n) => n.length > MAX_NAME_LENGTH)) return `Use nomes de até ${MAX_NAME_LENGTH} letras.`
  const lower = clean.map((n) => n.toLocaleLowerCase('pt-BR'))
  if (new Set(lower).size !== lower.length) return 'Duas fichas com o mesmo nome: mude um deles.'
  return null
}

export function checkTrainingDays(days: readonly number[]): string | null {
  if (!days.length) return 'Escolha pelo menos 1 dia de treino.'
  return null
}
