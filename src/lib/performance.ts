import type { Exercise, Session, SessionEntry, SetLog, TemplateItem } from '../types/domain'
import { epley1RM } from './oneRm'
import { estimateTemplateSeconds } from './time'

export function doneSets(entry: SessionEntry | undefined): SetLog[] {
  return (entry?.sets ?? []).filter((s): s is SetLog => s !== null)
}

export function formatKg(kg: number): string {
  return `${kg.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`
}

/** "3×10 com 20 kg" · "10, 9, 8 com 20 kg" · "20 kg×10, 22 kg×8" */
export function formatPerformance(sets: readonly SetLog[]): string {
  const first = sets[0]
  if (!first) return '—'
  const sameWeight = sets.every((s) => s.weightKg === first.weightKg)
  const sameReps = sets.every((s) => s.reps === first.reps)
  if (sameWeight && sameReps) return `${sets.length}×${first.reps} com ${formatKg(first.weightKg)}`
  if (sameWeight) return `${sets.map((s) => s.reps).join(', ')} com ${formatKg(first.weightKg)}`
  return sets.map((s) => `${formatKg(s.weightKg)}×${s.reps}`).join(', ')
}

/**
 * Sets done for an exercise in the most recent finished session that has it.
 * `history` must be finished sessions, newest first.
 */
export function lastPerformance(history: readonly Session[], exerciseId: string): SetLog[] | undefined {
  for (const session of history) {
    const entry = session.entries.find((e) => e.exerciseId === exerciseId && e.sets.some(Boolean))
    if (entry) return doneSets(entry)
  }
  return undefined
}

/**
 * Pre-filled values for a set:
 * - weight: what you already used today in this exercise (today's working weight),
 *   else today's target load (progression), else last time's same set;
 * - reps: last time's same set, else today's previous set; heavier than last time → today's previous set,
 *   else the bottom of the range;
 * - first time ever: no weight (type it once) and the bottom of the rep range.
 */
export function prefill(
  entry: SessionEntry,
  setIndex: number,
  last: readonly SetLog[] | undefined,
  item: Pick<TemplateItem, 'repMin'>,
  targetWeightKg: number | null = null,
): { weightKg: number; reps: number } {
  const current = entry.sets[setIndex]
  if (current) return { weightKg: current.weightKg, reps: current.reps }
  const todayPrev = entry.sets.slice(0, setIndex).filter((s): s is SetLog => s !== null).at(-1)
  const lastSame = last?.[setIndex] ?? last?.at(-1)
  const weightKg = todayPrev?.weightKg ?? targetWeightKg ?? lastSame?.weightKg ?? 0
  const heavierThanLast = lastSame !== undefined && weightKg > lastSame.weightKg
  return {
    weightKg,
    reps: heavierThanLast
      ? (todayPrev?.reps ?? item.repMin)
      : (lastSame?.reps ?? todayPrev?.reps ?? item.repMin),
  }
}

/** Bilateral dumbbell lifts use two dumbbells (weight is logged per dumbbell). */
export function loadMultiplier(exercise: Exercise | undefined): number {
  return exercise?.equipment === 'dumbbell' && !exercise.isUnilateral ? 2 : 1
}

/** Total volume = Σ sets × reps × load. */
export function sessionVolumeKg(session: Session, exercises: ReadonlyMap<string, Exercise>): number {
  let total = 0
  for (const entry of session.entries) {
    const mult = loadMultiplier(exercises.get(entry.exerciseId))
    for (const s of doneSets(entry)) total += s.weightKg * s.reps * mult
  }
  return Math.round(total)
}

export interface PersonalRecord {
  exerciseId: string
  kind: 'weight' | 'e1rm'
  value: number
  previous: number
}

/**
 * Records beaten in `session` versus all previous finished sessions:
 * heaviest weight and best estimated 1RM (Epley). The first time an exercise is done is not a record.
 */
export function findRecords(session: Session, history: readonly Session[]): PersonalRecord[] {
  const records: PersonalRecord[] = []
  for (const exerciseId of new Set(session.entries.map((e) => e.exerciseId))) {
    const today = session.entries.filter((e) => e.exerciseId === exerciseId).flatMap(doneSets)
    const before = history
      .filter((h) => h.id !== session.id)
      .flatMap((h) => h.entries.filter((e) => e.exerciseId === exerciseId).flatMap(doneSets))
    if (!today.length || !before.length) continue
    const maxW = (sets: SetLog[]) => Math.max(...sets.map((s) => s.weightKg))
    const max1rm = (sets: SetLog[]) => Math.max(...sets.map((s) => epley1RM(s.weightKg, s.reps)))
    if (maxW(today) > maxW(before)) {
      records.push({ exerciseId, kind: 'weight', value: maxW(today), previous: maxW(before) })
    }
    if (max1rm(today) > max1rm(before)) {
      records.push({ exerciseId, kind: 'e1rm', value: max1rm(today), previous: max1rm(before) })
    }
  }
  return records
}

export interface SessionSummary {
  durationSec: number
  estimatedSec: number
  volumeKg: number
  setsDone: number
  setsPlanned: number
  records: PersonalRecord[]
}

export function summarize(
  session: Session,
  history: readonly Session[],
  exercises: ReadonlyMap<string, Exercise>,
): SessionSummary {
  const end = session.finishedAt ?? session.startedAt
  return {
    durationSec: Math.max(0, Math.round((end - session.startedAt) / 1000)),
    estimatedSec: estimateTemplateSeconds(session.templateSnapshot.items),
    volumeKg: sessionVolumeKg(session, exercises),
    setsDone: session.entries.reduce((n, e) => n + doneSets(e).length, 0),
    setsPlanned: session.entries.reduce((n, e) => n + e.sets.length, 0),
    records: findRecords(session, history),
  }
}
