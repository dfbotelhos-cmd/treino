import type { Session, SetLog, TemplateItem } from '../types/domain'
import { doneSets, formatKg } from './performance'

/*
 * Double progression: stay at a load until every planned set reaches the top of the rep range,
 * then add load (and start again from the bottom of the range).
 */

export type SuggestionKind = 'first' | 'increase' | 'keep' | 'decrease' | 'deload'

export interface ProgressionSuggestion {
  kind: SuggestionKind
  /** Load to use today; null = no reference yet. */
  weightKg: number | null
  /** One sentence: why. */
  reason: string
}

export type ProgressionItem = Pick<TemplateItem, 'sets' | 'repMin' | 'repMax' | 'rirMin' | 'rirMax'>

/** Target increase: +2.5% (inside the 2–5% band), in whole equipment increments. */
const INCREASE_RATIO = 0.025
/** Target reduction after repeated misses: about 5%. */
const DECREASE_RATIO = 0.05
/** Above this the jump is only because the equipment has no smaller step. */
const MAX_INCREASE_RATIO = 0.05

const round2 = (n: number) => Math.round(n * 100) / 100

/**
 * Done sets of one exercise per session, newest first.
 * Only finished, non-deload sessions count: a deload week says nothing about strength.
 * `history` must be sorted newest first.
 */
export function exerciseHistory(history: readonly Session[], exerciseId: string): SetLog[][] {
  const result: SetLog[][] = []
  for (const session of history) {
    if (session.status !== 'finished' || session.isDeload) continue
    const entry = session.entries.find((e) => e.exerciseId === exerciseId && e.sets.some(Boolean))
    if (entry) result.push(doneSets(entry))
  }
  return result
}

/** +2.5% rounded to whole increments, at least one increment (the smallest jump the equipment allows). */
export function increasedLoad(weightKg: number, incrementKg: number): number {
  if (incrementKg <= 0) return weightKg
  const steps = Math.max(1, Math.round((weightKg * INCREASE_RATIO) / incrementKg))
  return round2(weightKg + steps * incrementKg)
}

/** About −5% rounded to whole increments, at least one increment, never below zero. */
export function reducedLoad(weightKg: number, incrementKg: number): number {
  if (incrementKg <= 0) return weightKg
  const steps = Math.max(1, Math.round((weightKg * DECREASE_RATIO) / incrementKg))
  return Math.max(0, round2(weightKg - steps * incrementKg))
}

const workingWeight = (sets: readonly SetLog[]) => Math.max(...sets.map((s) => s.weightKg))

/** Every planned set done at the working load with at least the top of the range. */
export function hitTopOfRange(sets: readonly SetLog[], item: ProgressionItem): boolean {
  if (sets.length < item.sets) return false
  const w = workingWeight(sets)
  return sets.every((s) => s.weightKg === w && s.reps >= item.repMax)
}

/** At least one set ended below the bottom of the range. */
export function missedBottomOfRange(sets: readonly SetLog[], item: ProgressionItem): boolean {
  return sets.some((s) => s.reps < item.repMin)
}

function rirText(item: ProgressionItem): string {
  return item.rirMin === item.rirMax ? `${item.rirMin}` : `${item.rirMin}–${item.rirMax}`
}

/**
 * What to do with the load today, from the previous sessions of this exercise (newest first).
 */
export function suggestProgression(
  sessions: readonly (readonly SetLog[])[],
  item: ProgressionItem,
  incrementKg: number,
  /** startKg: the load the person said they lift today (first questions), used only the first time. */
  options: { deload?: boolean; startKg?: number } = {},
): ProgressionSuggestion {
  const last = sessions.find((s) => s.length > 0)
  const lastW = last ? workingWeight(last) : null

  if (options.deload) {
    return {
      kind: 'deload',
      weightKg: lastW,
      reason:
        lastW === null
          ? 'Semana de deload: metade das séries, com carga leve e longe da falha.'
          : `Semana de deload: mesma carga (${formatKg(lastW)}), metade das séries e longe da falha, para recuperar.`,
    }
  }

  if (!last || lastW === null) {
    if (options.startKg) {
      return {
        kind: 'first',
        weightKg: options.startKg,
        reason: `Primeira vez: comece com ${formatKg(options.startKg)}, a carga que você informou, e ajuste para sobrarem ${rirText(item)} reps na reserva.`,
      }
    }
    return {
      kind: 'first',
      weightKg: null,
      reason: `Primeira vez: escolha uma carga em que sobrem ${rirText(item)} reps na reserva em cada série.`,
    }
  }

  if (hitTopOfRange(last, item)) {
    const next = increasedLoad(lastW, incrementKg)
    const ratio = lastW > 0 ? (next - lastW) / lastW : Infinity
    const how =
      ratio > MAX_INCREASE_RATIO ? 'o menor salto do equipamento' : `+${Math.round(ratio * 1000) / 10}%`.replace('.', ',')
    return {
      kind: 'increase',
      weightKg: next,
      reason: `Você fez ${item.repMax} reps nas ${last.length} séries com ${formatKg(lastW)}: suba para ${formatKg(next)} (${how}).`,
    }
  }

  const previous = sessions.filter((s) => s.length > 0)[1]
  if (missedBottomOfRange(last, item) && previous && missedBottomOfRange(previous, item)) {
    if (lastW === 0) {
      return {
        kind: 'keep',
        weightKg: 0,
        reason: `Abaixo de ${item.repMin} reps em 2 treinos seguidos: faça as reps que conseguir ou use uma variação mais fácil.`,
      }
    }
    const next = reducedLoad(lastW, incrementKg)
    return {
      kind: 'decrease',
      weightKg: next,
      reason: `Abaixo de ${item.repMin} reps em 2 treinos seguidos com ${formatKg(lastW)}: reduza para ${formatKg(next)} (ou mantenha, se foi só um dia ruim).`,
    }
  }

  if (missedBottomOfRange(last, item)) {
    return {
      kind: 'keep',
      weightKg: lastW,
      reason: `Abaixo de ${item.repMin} reps no último treino: mantenha ${formatKg(lastW)} e busque ${item.repMin}+ em todas as séries.`,
    }
  }

  return {
    kind: 'keep',
    weightKg: lastW,
    reason: `Mantenha ${formatKg(lastW)} e tente +1 rep por série até fazer ${item.repMax} nas ${item.sets} séries.`,
  }
}

/** "3×8–12 com 22 kg" */
export function formatTarget(item: Pick<TemplateItem, 'sets' | 'repMin' | 'repMax'>, weightKg: number | null): string {
  const reps = item.repMin === item.repMax ? `${item.repMin}` : `${item.repMin}–${item.repMax}`
  return `${item.sets}×${reps}${weightKg === null ? '' : ` com ${formatKg(weightKg)}`}`
}
