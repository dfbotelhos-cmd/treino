import { EQUIPMENT, type Equipment, type Exercise } from '../../types/domain'
import { ALLERGENS, INJURIES, type Allergen, type DietStyle, type Experience, type Goal, type Injury, type OnboardingAnswers, type Sex, type TrainingTime } from '../../types/plan'
import { MUSCLE_LABELS, WEEKDAY_SHORT } from '../../lib/labels'
import { minHealthyKg } from '../../lib/plan/energy'
import { ALLERGEN_LABELS, FOODS, foodAllowed } from '../../lib/plan/foods'
import { INJURY_BLOCKS } from '../../lib/plan/workout'
import { SESSION_MINUTES, sessionTimeLabel } from '../../lib/plan/sessionTime'

/* The scripted questions of the first-run bot: text, kind of answer, options and checks. Works offline. */

export type Draft = Partial<OnboardingAnswers>
export interface Option<T> {
  value: T
  label: string
}

type NumberField = 'age' | 'heightCm' | 'weightKg' | 'targetKg'
type ChoiceField = 'sex' | 'goal' | 'experience' | 'minutesPerWorkout' | 'trainingTime' | 'dietStyle' | 'mealsPerDay'
type MultiField = 'equipment' | 'injuries' | 'allergies'

export type Question = { id: string; text: (d: Draft) => string; hint?: string; skip?: (d: Draft) => boolean } & (
  | { kind: 'number'; field: NumberField; unit: string; min: number; max: number; decimals: boolean }
  | { kind: 'choice'; field: ChoiceField; options: Option<string | number>[] }
  | { kind: 'multi'; field: MultiField; options: Option<string>[]; noneLabel?: string; allLabel?: string }
  | { kind: 'days' }
  | { kind: 'exercises'; field: 'favoriteExerciseIds' | 'avoidExerciseIds' }
  | { kind: 'loads' }
  | { kind: 'foods'; field: 'dislikedFoodIds' | 'likedFoodIds' }
)

export const SEX: Option<Sex>[] = [
  { value: 'male', label: 'Masculino' },
  { value: 'female', label: 'Feminino' },
]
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
const MINUTES: Option<number>[] = SESSION_MINUTES.map((m) => ({ value: m, label: sessionTimeLabel(m) }))
const TIMES: Option<TrainingTime>[] = [
  { value: 'morning', label: 'Manhã' },
  { value: 'afternoon', label: 'Tarde' },
  { value: 'evening', label: 'Noite' },
]
export const EQUIPMENT_OPTIONS: Record<Equipment, string> = {
  dumbbell: 'Halteres',
  barbell: 'Barras e anilhas',
  machine: 'Máquinas',
  cable: 'Polia (cabos)',
  plateLoaded: 'Leg press, hack e outros de anilha',
  bodyweight: 'Paralelas e barra fixa',
}
export const INJURY_LABELS: Record<Injury, string> = {
  shoulder: 'Ombro',
  elbow: 'Cotovelo',
  wrist: 'Punho',
  lowerBack: 'Lombar',
  knee: 'Joelho',
}
export const DIET_STYLES: Option<DietStyle>[] = [
  { value: 'omnivore', label: 'Como de tudo' },
  { value: 'noRedMeat', label: 'Não como carne vermelha' },
  { value: 'vegetarian', label: 'Vegetariano (como ovo e leite)' },
  { value: 'vegan', label: 'Vegano' },
]
const MEALS: Option<number>[] = [3, 4, 5, 6].map((n) => ({ value: n, label: `${n} refeições` }))

/** Monday first, as people read a week. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]
export const dayLabel = (d: number) => WEEKDAY_SHORT[d] ?? ''

/** Lifts asked in "cargas atuais" (those people usually know). */
export const LOAD_LIFTS = ['supino-reto', 'agachamento-livre', 'puxada-alta', 'leg-press-45']

export const QUESTIONS: Question[] = [
  { id: 'age', kind: 'number', field: 'age', unit: 'anos', min: 13, max: 90, decimals: false, text: () => 'Primeiro: quantos anos você tem?' },
  { id: 'sex', kind: 'choice', field: 'sex', options: SEX, text: () => 'Sexo biológico?', hint: 'Só muda a conta das calorias.' },
  { id: 'height', kind: 'number', field: 'heightCm', unit: 'cm', min: 120, max: 220, decimals: false, text: () => 'Qual a sua altura?' },
  { id: 'weight', kind: 'number', field: 'weightKg', unit: 'kg', min: 30, max: 250, decimals: true, text: () => 'E o seu peso hoje?' },
  { id: 'goal', kind: 'choice', field: 'goal', options: GOALS, text: () => 'Qual é o seu objetivo principal?' },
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
  },
  { id: 'experience', kind: 'choice', field: 'experience', options: EXPERIENCE, text: () => 'Há quanto tempo você faz musculação?' },
  { id: 'days', kind: 'days', text: () => 'Em quais dias você pode treinar?', hint: 'De 2 a 6 dias.' },
  { id: 'minutes', kind: 'choice', field: 'minutesPerWorkout', options: MINUTES, text: () => 'Quanto tempo você tem por treino?' },
  { id: 'time', kind: 'choice', field: 'trainingTime', options: TIMES, text: () => 'Em que horário você costuma treinar?' },
  {
    id: 'equipment',
    kind: 'multi',
    field: 'equipment',
    options: EQUIPMENT.map((e) => ({ value: e, label: EQUIPMENT_OPTIONS[e] })),
    allLabel: 'Academia completa',
    text: () => 'O que tem no lugar onde você treina?',
  },
  {
    id: 'injuries',
    kind: 'multi',
    field: 'injuries',
    options: INJURIES.map((i) => ({ value: i, label: INJURY_LABELS[i] })),
    noneLabel: 'Nenhuma',
    text: () => 'Sente dor ou tem lesão em algum lugar?',
  },
  { id: 'favorites', kind: 'exercises', field: 'favoriteExerciseIds', text: () => 'Tem exercícios que você gosta e quer manter?', hint: 'Opcional.' },
  { id: 'avoid', kind: 'exercises', field: 'avoidExerciseIds', text: () => 'E algum que você não quer fazer?', hint: 'Opcional.' },
  {
    id: 'loads',
    kind: 'loads',
    skip: (d) => d.experience === 'none',
    text: () => 'Sabe suas cargas atuais? Preencha só as que souber.',
    hint: 'Viram a sugestão de carga do primeiro treino.',
  },
  { id: 'style', kind: 'choice', field: 'dietStyle', options: DIET_STYLES, text: () => 'Agora a dieta. Como você come?' },
  {
    id: 'allergies',
    kind: 'multi',
    field: 'allergies',
    options: ALLERGENS.map((a) => ({ value: a, label: ALLERGEN_LABELS[a] })),
    noneLabel: 'Nenhuma',
    text: () => 'Tem alergia ou intolerância a algum alimento?',
    hint: 'Nenhum alimento com elas vai aparecer no cardápio.',
  },
  { id: 'disliked', kind: 'foods', field: 'dislikedFoodIds', text: () => 'Algum destes você não come de jeito nenhum?', hint: 'Opcional.' },
  { id: 'liked', kind: 'foods', field: 'likedFoodIds', text: () => 'E quais você mais gosta? Eles aparecem mais.', hint: 'Opcional.' },
  { id: 'meals', kind: 'choice', field: 'mealsPerDay', options: MEALS, text: () => 'Quantas refeições por dia ficam bem para você?' },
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
    case 'multi':
      return d[q.field] !== undefined && (q.field !== 'equipment' || (d.equipment?.length ?? 0) > 0)
    case 'days':
      return d.days !== undefined && checkDays(d.days) === null
    case 'exercises':
    case 'foods':
      return d[q.field] !== undefined
    case 'loads':
      return d.loads !== undefined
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
  if (q.field === 'age' && value < q.min) return 'O app monta planos a partir de 13 anos.'
  if (value < q.min || value > q.max) return `Digite um valor entre ${q.min} e ${q.max} ${q.unit}.`
  if (q.field === 'targetKg' && d.weightKg !== undefined) {
    const kg = (n: number) => `${String(n).replace('.', ',')} kg`
    if (d.goal === 'gain' && value <= d.weightKg) return `Para ganhar massa, a meta precisa ser maior que o peso de hoje (${kg(d.weightKg)}).`
    if (d.goal === 'lose' && value >= d.weightKg) return `Para perder gordura, a meta precisa ser menor que o peso de hoje (${kg(d.weightKg)}).`
    const min = d.heightCm ? minHealthyKg(d.heightCm) : 0
    if (d.goal === 'lose' && value < min) return `Esse peso fica abaixo da faixa saudável para a sua altura. O mínimo é ${kg(min)}.`
    if (Math.abs(value - d.weightKg) > 30) return 'Para um plano só, use uma meta de até 30 kg de diferença. Depois dá para ajustar.'
  }
  return null
}

export function checkDays(days: readonly number[]): string | null {
  if (days.length < 2) return 'Escolha pelo menos 2 dias.'
  if (days.length > 6) return 'Escolha no máximo 6 dias: pelo menos 1 de descanso ajuda o corpo a se recuperar.'
  return null
}

/** Exercises that can be chosen with the equipment and the pains already answered. */
export function exerciseChoices(library: readonly Exercise[], d: Draft, field: 'favoriteExerciseIds' | 'avoidExerciseIds') {
  const blocked = new Set((d.injuries ?? []).flatMap((i) => INJURY_BLOCKS[i]))
  const other = new Set(field === 'avoidExerciseIds' ? (d.favoriteExerciseIds ?? []) : [])
  const usable = library.filter((e) => !e.archived && (d.equipment ?? []).includes(e.equipment) && !blocked.has(e.id) && !other.has(e.id))
  return Object.entries(MUSCLE_LABELS)
    .map(([muscle, label]) => ({ label, exercises: usable.filter((e) => e.primaryMuscle === muscle) }))
    .filter((g) => g.exercises.length)
}

export function loadLifts(library: readonly Exercise[], d: Draft): Exercise[] {
  const blocked = new Set([...(d.avoidExerciseIds ?? []), ...(d.injuries ?? []).flatMap((i) => INJURY_BLOCKS[i])])
  return LOAD_LIFTS.map((id) => library.find((e) => e.id === id)).filter(
    (e): e is Exercise => Boolean(e && (d.equipment ?? []).includes(e.equipment) && !blocked.has(e.id)),
  )
}

const FOOD_GROUP_LABELS: Record<string, string> = {
  carb: 'Carboidratos',
  legume: 'Feijões',
  protein: 'Carnes, peixes e ovos',
  dairy: 'Leite e derivados',
  nuts: 'Castanhas e amendoim',
  fruit: 'Frutas',
  veg: 'Verduras e legumes',
}

/** Foods the person can still eat (allergies and diet style already answered), grouped. */
export function foodChoices(d: Draft, field: 'dislikedFoodIds' | 'likedFoodIds') {
  const rules = {
    style: d.dietStyle ?? 'omnivore',
    allergies: d.allergies ?? ([] as Allergen[]),
    dislikedFoodIds: field === 'likedFoodIds' ? (d.dislikedFoodIds ?? []) : [],
  }
  const usable = FOODS.filter((f) => f.group !== 'extra' && foodAllowed(f, rules))
  return Object.entries(FOOD_GROUP_LABELS)
    .map(([group, label]) => ({ label, foods: usable.filter((f) => f.group === group) }))
    .filter((g) => g.foods.length)
}

/** Every answer needed to build the plan, with defaults for the optional ones; null if something is missing. */
export function completeAnswers(d: Draft): OnboardingAnswers | null {
  const { age, sex, heightCm, weightKg, goal, experience, days, minutesPerWorkout, trainingTime, equipment, dietStyle, mealsPerDay } = d
  if (
    age === undefined || !sex || heightCm === undefined || weightKg === undefined || !goal || !experience || !days ||
    !minutesPerWorkout || !trainingTime || !equipment?.length || !dietStyle || !mealsPerDay
  ) {
    return null
  }
  const targetKg = goal === 'maintain' ? weightKg : d.targetKg
  if (targetKg === undefined) return null
  return {
    age, sex, heightCm, weightKg, goal, targetKg, experience, days, minutesPerWorkout, trainingTime, equipment, dietStyle, mealsPerDay,
    injuries: d.injuries ?? [],
    favoriteExerciseIds: d.favoriteExerciseIds ?? [],
    avoidExerciseIds: d.avoidExerciseIds ?? [],
    loads: d.loads ?? {},
    allergies: d.allergies ?? [],
    dislikedFoodIds: d.dislikedFoodIds ?? [],
    likedFoodIds: d.likedFoodIds ?? [],
  }
}
