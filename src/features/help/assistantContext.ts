import { sortByDate } from '../../lib/bodyWeight'
import { parseIsoDate } from '../../lib/dates'
import { formatKg } from '../../lib/performance'
import { WEEKDAY_LABELS, WEEKDAY_SHORT } from '../../lib/labels'
import { ALLERGEN_LABELS, FOOD_BY_ID } from '../../lib/plan/foods'
import type { BodyWeight, Settings, WeekDayPlan, WorkoutTemplate } from '../../types/domain'
import type { OnboardingAnswers } from '../../types/plan'
import { DIET_STYLES, EQUIPMENT_OPTIONS, EXPERIENCE, GOALS, INJURY_LABELS, SEX, WEEK_ORDER } from '../onboarding/questions'
import { sessionTimeLabel } from '../../lib/plan/sessionTime'

export interface ContextInput {
  answers?: OnboardingAnswers
  settings?: Settings
  templates?: readonly WorkoutTemplate[]
  week?: readonly WeekDayPlan[]
  weights?: readonly BodyWeight[]
  today: Date
}

const MAX_CHARS = 3000
const labelOf = <T>(options: { value: T; label: string }[], value: T) => options.find((o) => o.value === value)?.label ?? ''
const list = (items: string[]) => (items.length ? items.join(', ') : 'nenhuma')
const date = (iso: string) => parseIsoDate(iso).toLocaleDateString('pt-BR')

/**
 * What the assistant knows about the person: the plan and its numbers, so answers can be concrete.
 * Never the name or the e-mail (the privacy text says so).
 */
export function buildAssistantContext(input: ContextInput): string {
  const { answers: a, settings, templates = [], week = [], weights = [], today } = input
  const lines = [`Hoje: ${WEEKDAY_LABELS[today.getDay()]}, ${today.toLocaleDateString('pt-BR')}.`]

  if (a) {
    lines.push(`Idade: ${a.age} anos. Sexo: ${labelOf(SEX, a.sex).toLowerCase()}. Altura: ${a.heightCm} cm.`)
    lines.push(`Objetivo: ${labelOf(GOALS, a.goal).toLowerCase()}. Experiência com musculação: ${labelOf(EXPERIENCE, a.experience).toLowerCase()}.`)
    lines.push(
      `Treina ${a.days.length}× por semana, treinos de ${sessionTimeLabel(a.minutesPerWorkout).toLowerCase()}. Equipamento: ${list(a.equipment.map((e) => EQUIPMENT_OPTIONS[e]))}.`,
    )
    lines.push(`Dores ou lesões informadas: ${list(a.injuries.map((i) => INJURY_LABELS[i].toLowerCase()))}.`)
    lines.push(`Alimentação: ${labelOf(DIET_STYLES, a.dietStyle).toLowerCase()}, ${a.mealsPerDay} refeições por dia.`)
    lines.push(`Alergias: ${list(a.allergies.map((x) => ALLERGEN_LABELS[x].toLowerCase()))}.`)
    const disliked = a.dislikedFoodIds.map((id) => FOOD_BY_ID.get(id)?.name.toLowerCase()).filter((n): n is string => !!n)
    if (disliked.length) lines.push(`Não come: ${disliked.join(', ')}.`)
  } else {
    lines.push('Não respondeu às perguntas iniciais: o treino e a dieta são os originais do app.')
  }

  const latest = sortByDate(weights).at(-1)
  if (latest) lines.push(`Peso atual: ${formatKg(latest.kg)} (pesagem de ${date(latest.date)}).`)
  else if (a) lines.push(`Peso informado: ${formatKg(a.weightKg)}.`)

  if (settings) {
    const goal = settings.bodyWeightGoal
    lines.push(`Meta de peso: ${formatKg(goal.targetKg)} até ${date(goal.targetDate)} (começou com ${formatKg(goal.startKg)}).`)
    const plan = settings.dietPlan
    const diet = `Metas da dieta: ${settings.dietTargets.kcal} kcal e ${settings.dietTargets.proteinG} g de proteína por dia`
    lines.push(
      plan
        ? `${diet} (carboidratos ${plan.carbsG} g, gordura ${plan.fatG} g); cardápio montado pelas perguntas, com ${plan.meals.length} refeições.`
        : `${diet}; cardápio original do app.`,
    )
    lines.push(`Deload a cada ${settings.deloadEveryWeeks} semanas.`)
  }

  if (templates.length) {
    lines.push(`Fichas: ${templates.map((t) => `${t.name} (${t.items.length} exercícios)`).join('; ')}.`)
    const name = (id: string | null) => templates.find((t) => t.id === id)?.name ?? 'descanso'
    const byDay = new Map(week.map((d) => [d.day, d.templateId]))
    lines.push(`Semana: ${WEEK_ORDER.map((d) => `${WEEKDAY_SHORT[d]} ${name(byDay.get(d) ?? null)}`).join(', ')}.`)
  }

  return lines.join('\n').slice(0, MAX_CHARS)
}
