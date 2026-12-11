import {
  MUSCLE_GROUPS,
  type Exercise,
  type MuscleGroup,
  type Session,
  type WeekDayPlan,
  type WorkoutTemplate,
} from '../types/domain'
import { addDays, isoDateOf } from './dates'
import { doneSets } from './performance'

/** Weekly sets per muscle usually recommended for hypertrophy. */
export const VOLUME_RANGE = { min: 10, max: 20 } as const

/**
 * A set counts 1 for the exercise's main muscle and half for each secondary one,
 * so rows don't inflate biceps as much as curls do.
 */
export const SECONDARY_WEIGHT = 0.5

export type MuscleSets = Record<MuscleGroup, number>

export function emptyMuscleSets(): MuscleSets {
  return Object.fromEntries(MUSCLE_GROUPS.map((m) => [m, 0])) as MuscleSets
}

function addSets(acc: MuscleSets, exercise: Exercise | undefined, sets: number): void {
  if (!exercise || sets <= 0) return
  acc[exercise.primaryMuscle] += sets
  for (const m of exercise.secondaryMuscles) {
    if (m !== exercise.primaryMuscle) acc[m] += sets * SECONDARY_WEIGHT
  }
}

/** Finished sessions started in the week that begins on `mondayIso` (Monday → Sunday). */
export function sessionsInWeek(sessions: readonly Session[], mondayIso: string): Session[] {
  const end = addDays(mondayIso, 7)
  return sessions.filter((s) => {
    if (s.status !== 'finished') return false
    const day = isoDateOf(s.startedAt)
    return day >= mondayIso && day < end
  })
}

/** Sets actually done, per muscle (the exercise really done counts, not the one it replaced). */
export function doneSetsByMuscle(sessions: readonly Session[], exercises: ReadonlyMap<string, Exercise>): MuscleSets {
  const acc = emptyMuscleSets()
  for (const session of sessions) {
    for (const entry of session.entries) addSets(acc, exercises.get(entry.exerciseId), doneSets(entry).length)
  }
  return acc
}

/** Sets per muscle the week plan asks for (each training day's template, as it is now). */
export function plannedSetsByMuscle(
  weekPlan: readonly WeekDayPlan[],
  templates: ReadonlyMap<string, WorkoutTemplate>,
  exercises: ReadonlyMap<string, Exercise>,
): MuscleSets {
  const acc = emptyMuscleSets()
  for (const day of weekPlan) {
    const template = day.templateId ? templates.get(day.templateId) : undefined
    for (const item of template?.items ?? []) addSets(acc, exercises.get(item.exerciseId), item.sets)
  }
  return acc
}

export type VolumeStatus = 'below' | 'in' | 'above'

export function volumeStatus(sets: number): VolumeStatus {
  if (sets < VOLUME_RANGE.min) return 'below'
  if (sets > VOLUME_RANGE.max) return 'above'
  return 'in'
}

/** 7.5 → "7,5" · 12 → "12" */
export function formatSets(sets: number): string {
  return sets.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
}
