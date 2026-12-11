import type { Session, SetLog } from '../types/domain'
import { epley1RM } from './oneRm'
import { doneSets } from './performance'

/** One session of one exercise: the numbers the progress chart plots. */
export interface ExercisePoint {
  sessionId: string
  at: number
  sets: SetLog[]
  maxWeightKg: number
  /** Best estimated 1RM (Epley) among the sets. */
  bestE1rm: number
  maxReps: number
  isDeload: boolean
}

function point(session: Session, exerciseId: string): ExercisePoint | null {
  const sets = session.entries.filter((e) => e.exerciseId === exerciseId).flatMap(doneSets)
  if (!sets.length) return null
  return {
    sessionId: session.id,
    at: session.startedAt,
    sets,
    maxWeightKg: Math.max(...sets.map((s) => s.weightKg)),
    bestE1rm: Math.max(...sets.map((s) => epley1RM(s.weightKg, s.reps))),
    maxReps: Math.max(...sets.map((s) => s.reps)),
    isDeload: session.isDeload,
  }
}

/** Every finished session with this exercise done, oldest first. */
export function exerciseTimeline(sessions: readonly Session[], exerciseId: string): ExercisePoint[] {
  return sessions
    .filter((s) => s.status === 'finished')
    .map((s) => point(s, exerciseId))
    .filter((p): p is ExercisePoint => p !== null)
    .sort((a, b) => a.at - b.at)
}

export interface ExerciseOverview {
  exerciseId: string
  sessions: number
  lastAt: number
  maxWeightKg: number
  bestE1rm: number
}

/** Exercises with at least one set done, most recently trained first. */
export function exercisesWithHistory(sessions: readonly Session[]): ExerciseOverview[] {
  const ids = new Set(sessions.filter((s) => s.status === 'finished').flatMap((s) => s.entries.map((e) => e.exerciseId)))
  const list: ExerciseOverview[] = []
  for (const exerciseId of ids) {
    const points = exerciseTimeline(sessions, exerciseId)
    const last = points.at(-1)
    if (!last) continue
    list.push({
      exerciseId,
      sessions: points.length,
      lastAt: last.at,
      maxWeightKg: Math.max(...points.map((p) => p.maxWeightKg)),
      bestE1rm: Math.max(...points.map((p) => p.bestE1rm)),
    })
  }
  return list.sort((a, b) => b.lastAt - a.lastAt)
}

/** Bodyweight-only history (never any load): the chart shows reps instead of kg. */
export function isRepsOnly(points: readonly ExercisePoint[]): boolean {
  return points.length > 0 && points.every((p) => p.maxWeightKg === 0)
}
