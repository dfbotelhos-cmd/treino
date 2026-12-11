import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import type { Exercise, WorkoutTemplate } from '../types/domain'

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
