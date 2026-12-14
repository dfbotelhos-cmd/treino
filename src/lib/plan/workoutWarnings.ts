import type { MuscleGroup } from '../../types/domain'
import { MUSCLE_LABELS } from '../labels'
import { FILL_MARGIN_MIN, MAJOR_MUSCLES, weeklySetTarget } from './split'
import type { WorkoutInput } from './workout'

/** A session that stayed shorter than the time chosen, and why. */
export interface Short {
  name: string
  minutes: number
  /** volume: more sets would pass twice the experience's volume; library: no more exercises to add. */
  reason: 'volume' | 'library'
}

export interface WarningInput {
  input: WorkoutInput
  missing: ReadonlySet<MuscleGroup>
  cut: boolean
  short: readonly Short[]
  weekly: Partial<Record<MuscleGroup, number>>
}

/** Notes shown under the plan: pain, missing exercises, time trims and sessions left short. */
export function warnings({ input, missing, cut, short, weekly }: WarningInput) {
  const out: string[] = []
  if (input.injuries.length) {
    out.push(
      'Com dor ou lesão, fale com um médico ou fisioterapeuta antes de começar. Tirei os exercícios que mais forçam essa região; se outro doer, pare e troque.',
    )
  }
  if (missing.size) {
    const names = [...missing].map((m) => MUSCLE_LABELS[m].toLowerCase()).join(', ')
    out.push(`Sem exercício para ${names} com o equipamento e as restrições escolhidos. Dá para adicionar na biblioteca.`)
  }
  // A muscle "lost" sets when it ended more than 2 below its weekly target (rounding alone loses 1 or 2).
  const low = MAJOR_MUSCLES.filter((m) => !missing.has(m) && (weekly[m] ?? 0) < weeklySetTarget(m, input.experience) - 2)
  if (cut && low.length) {
    const names = low.map((m) => `${MUSCLE_LABELS[m].toLowerCase()} (${weekly[m] ?? 0} de ${weeklySetTarget(m, input.experience)})`).join(', ')
    out.push(`Para caber em ${input.minutesPerWorkout} min, ficaram menos séries por semana em ${names}. Se puder, aumente o tempo.`)
  } else if (cut) {
    out.push(`Para caber em ${input.minutesPerWorkout} min, alguns exercícios ficaram com menos séries ou saíram.`)
  }
  const shortText = (reason: Short['reason']) =>
    short
      .filter((s) => s.reason === reason)
      .map((s) => `${s.name} (${s.minutes} min)`)
      .join(', ')
  const fullMin = input.minutesPerWorkout - FILL_MARGIN_MIN
  if (shortText('volume')) {
    out.push(
      `Ficaram com menos de ${fullMin} min: ${shortText('volume')}. Mais séries passariam do dobro do volume indicado para a sua experiência.`,
    )
  }
  if (shortText('library')) {
    out.push(
      `Ficaram com menos de ${fullMin} min: ${shortText('library')}. Faltam exercícios na biblioteca, com o equipamento e as restrições escolhidos, para encher o tempo.`,
    )
  }
  if (input.experience === 'none') {
    out.push('Nas 2 primeiras semanas, use cargas leves e foque em aprender o movimento. Na dúvida, peça ajuda a um professor da academia.')
  }
  return out
}
