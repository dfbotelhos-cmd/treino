import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { lastPerformance } from '../lib/performance'
import type { Exercise, Session, SetLog, Settings, WorkoutTemplate } from '../types/domain'

export function useSettings(): Settings | undefined {
  return useLiveQuery(() => db.settings.get('app'))
}

/** Finished sessions, newest first. */
export async function finishedSessions(): Promise<Session[]> {
  const list = await db.sessions.where('status').equals('finished').toArray()
  return list.sort((a, b) => b.startedAt - a.startedAt)
}

/** Sets of the last finished session with this exercise. null = never done; undefined = loading. */
export function useLastPerformance(exerciseId: string): SetLog[] | null | undefined {
  return useLiveQuery(async () => {
    const withExercise = await db.sessions.where('exerciseIds').equals(exerciseId).toArray()
    const finished = withExercise.filter((s) => s.status === 'finished').sort((a, b) => b.startedAt - a.startedAt)
    return lastPerformance(finished, exerciseId) ?? null
  }, [exerciseId])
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
