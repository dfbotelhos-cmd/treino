import type { BodyWeight, Settings } from '../types/domain'
import { addDays, daysBetween } from './dates'

/** Monthly moving average: the weigh-ins of the last 4 weeks (the diet doc: "compare a média do mês"). */
export const AVG_WINDOW_DAYS = 28

/** Healthy gain from the diet doc: +0,2 a 0,3 kg por semana. */
export const IDEAL_PACE_KG_WEEK = { min: 0.2, max: 0.3 } as const

export type WeightGoal = Settings['bodyWeightGoal']

export interface WeightPoint {
  date: string
  kg: number
  /** Mean of the weigh-ins in the 28 days ending on this date. */
  avgKg: number
}

const round2 = (n: number) => Math.round(n * 100) / 100

export function sortByDate(entries: readonly BodyWeight[]): BodyWeight[] {
  return [...entries].sort((a, b) => a.date.localeCompare(b.date))
}

export function withMovingAverage(entries: readonly BodyWeight[]): WeightPoint[] {
  const sorted = sortByDate(entries)
  return sorted.map((e) => {
    const from = addDays(e.date, -(AVG_WINDOW_DAYS - 1))
    const window = sorted.filter((w) => w.date >= from && w.date <= e.date)
    return { date: e.date, kg: e.kg, avgKg: round2(window.reduce((sum, w) => sum + w.kg, 0) / window.length) }
  })
}

/** Goal line: straight from the start weight to the target (+1 kg/month), flat before and after. */
export function goalKgAt(goal: WeightGoal, date: string): number {
  if (date <= goal.startDate) return goal.startKg
  if (date >= goal.targetDate) return goal.targetKg
  const t = daysBetween(goal.startDate, date) / daysBetween(goal.startDate, goal.targetDate)
  return round2(goal.startKg + (goal.targetKg - goal.startKg) * t)
}

/**
 * Gain per week over the last 4 weeks of weigh-ins (least-squares slope, so one heavy day
 * doesn't swing it). null until there are 2+ weigh-ins at least 2 weeks apart.
 */
export function weeklyPaceKg(entries: readonly BodyWeight[]): number | null {
  const sorted = sortByDate(entries)
  const last = sorted.at(-1)
  if (!last) return null
  const recent = sorted.filter((e) => e.date >= addDays(last.date, -AVG_WINDOW_DAYS))
  const first = recent[0]
  if (!first || recent.length < 2 || daysBetween(first.date, last.date) < 14) return null
  const xs = recent.map((e) => daysBetween(first.date, e.date))
  const meanX = xs.reduce((a, b) => a + b, 0) / xs.length
  const meanY = recent.reduce((a, e) => a + e.kg, 0) / recent.length
  let num = 0
  let den = 0
  recent.forEach((e, i) => {
    const dx = (xs[i] ?? 0) - meanX
    num += dx * (e.kg - meanY)
    den += dx * dx
  })
  return den === 0 ? null : round2((num / den) * 7)
}

/** 57.35 → "57,4 kg" (one decimal, the precision of a bathroom scale). */
export function formatBodyKg(kg: number): string {
  return `${kg.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg`
}

/** +0.25 → "+0,25 kg" · −0.1 → "−0,1 kg" */
export function formatSignedKg(kg: number): string {
  const abs = Math.abs(kg).toLocaleString('pt-BR', { maximumFractionDigits: 2 })
  return `${kg > 0 ? '+' : kg < 0 ? '−' : ''}${abs} kg`
}
