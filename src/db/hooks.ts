import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { deloadStatus, type DeloadStatus } from '../lib/deload'
import type { BodyWeight, Exercise, Session, Settings, WorkoutTemplate } from '../types/domain'

export function useSettings(): Settings | undefined {
  return useLiveQuery(() => db.settings.get('app'))
}

/** Finished sessions, newest first. */
export async function finishedSessions(): Promise<Session[]> {
  const list = await db.sessions.where('status').equals('finished').toArray()
  return list.sort((a, b) => b.startedAt - a.startedAt)
}

/** All finished sessions, newest first. undefined = loading. */
export function useFinishedSessions(): Session[] | undefined {
  return useLiveQuery(() => finishedSessions())
}

/** Weigh-ins, oldest first. */
export function useBodyWeights(): BodyWeight[] | undefined {
  return useLiveQuery(() => db.bodyWeights.orderBy('date').toArray())
}

/** Meals marked as done on a date (YYYY-MM-DD). undefined = loading. */
export function useDoneMeals(date: string): string[] | undefined {
  return useLiveQuery(async () => (await db.dietLogs.get(date))?.doneMealIds ?? [], [date])
}

/** Finished sessions that have this exercise, newest first. undefined = loading. */
export function useExerciseSessions(exerciseId: string): Session[] | undefined {
  return useLiveQuery(async () => {
    const withExercise = await db.sessions.where('exerciseIds').equals(exerciseId).toArray()
    return withExercise.filter((s) => s.status === 'finished').sort((a, b) => b.startedAt - a.startedAt)
  }, [exerciseId])
}

export async function currentDeloadStatus(now = new Date()): Promise<DeloadStatus | undefined> {
  const settings = await db.settings.get('app')
  if (!settings) return undefined
  const first = await db.sessions.where('status').equals('finished').sortBy('startedAt')
  return deloadStatus({
    now,
    everyWeeks: settings.deloadEveryWeeks,
    firstSessionAt: first[0]?.startedAt,
    lastDeloadWeekStart: settings.lastDeloadWeekStart,
  })
}

export function useDeloadStatus(): DeloadStatus | undefined {
  return useLiveQuery(() => currentDeloadStatus())
}

/** Finished sessions started today (local time). */
export function useFinishedToday(): Session[] | undefined {
  return useLiveQuery(async () => {
    const midnight = new Date()
    midnight.setHours(0, 0, 0, 0)
    const list = await db.sessions.where('startedAt').aboveOrEqual(midnight.getTime()).toArray()
    return list.filter((s) => s.status === 'finished')
  })
}

export function useTemplates(): WorkoutTemplate[] | undefined {
  return useLiveQuery(() => db.templates.orderBy('order').toArray())
}

export function useExerciseMap(): Map<string, Exercise> | undefined {
  return useLiveQuery(async () => {
    const all = await db.exercises.toArray()
    return new Map(all.map((e) => [e.id, e]))
  })
}

export function useWeekPlan() {
  return useLiveQuery(() => db.weekPlan.orderBy('day').toArray())
}

/** Template planned for a weekday (0 = Sunday). null = rest day; undefined = loading. */
export function useTemplateForDay(day: number): WorkoutTemplate | null | undefined {
  return useLiveQuery(async () => {
    const plan = await db.weekPlan.get(day)
    if (!plan?.templateId) return null
    return (await db.templates.get(plan.templateId)) ?? null
  }, [day])
}
