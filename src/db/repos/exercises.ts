import { db } from '../db'
import { newId } from '../../lib/ids'
import type { Exercise } from '../../types/domain'

export function blankExercise(): Exercise {
  return {
    id: newId(),
    name: '',
    primaryMuscle: 'chest',
    secondaryMuscles: [],
    equipment: 'machine',
    isCompound: false,
    isUnilateral: false,
    techniqueNotes: '',
    defaultExecSecondsPerSet: 40,
    substituteIds: [],
  }
}

/** Saves the exercise and keeps substitute links symmetric (A ↔ B). */
export async function saveExercise(exercise: Exercise): Promise<void> {
  await db.transaction('rw', db.exercises, async () => {
    const before = await db.exercises.get(exercise.id)
    const oldSubs = new Set(before?.substituteIds ?? [])
    const newSubs = new Set(exercise.substituteIds.filter((id) => id !== exercise.id))
    await db.exercises.put({ ...exercise, substituteIds: [...newSubs] })

    for (const id of new Set([...oldSubs, ...newSubs])) {
      const other = await db.exercises.get(id)
      if (!other) continue
      const links = new Set(other.substituteIds)
      if (newSubs.has(id)) links.add(exercise.id)
      else links.delete(exercise.id)
      await db.exercises.update(id, { substituteIds: [...links] })
    }
  })
}

export interface ExerciseUsage {
  templateNames: string[]
  sessionCount: number
}

export async function exerciseUsage(id: string): Promise<ExerciseUsage> {
  const templates = await db.templates.toArray()
  const templateNames = templates.filter((t) => t.items.some((i) => i.exerciseId === id)).map((t) => t.name)
  const sessionCount = await db.sessions.where('exerciseIds').equals(id).count()
  return { templateNames, sessionCount }
}

export type RemoveResult = { status: 'deleted' } | { status: 'archived' } | { status: 'inUse'; templateNames: string[] }

/**
 * Exercises used in a template can't be removed (remove them from the template first).
 * Exercises with history are archived instead of deleted, so past sessions keep their names.
 */
export async function removeExercise(id: string): Promise<RemoveResult> {
  const usage = await exerciseUsage(id)
  if (usage.templateNames.length) return { status: 'inUse', templateNames: usage.templateNames }
  return db.transaction('rw', db.exercises, async () => {
    const all = await db.exercises.toArray()
    for (const other of all) {
      if (other.substituteIds.includes(id)) {
        await db.exercises.update(other.id, { substituteIds: other.substituteIds.filter((s) => s !== id) })
      }
    }
    if (usage.sessionCount > 0) {
      await db.exercises.update(id, { archived: true, substituteIds: [] })
      return { status: 'archived' } as const
    }
    await db.exercises.delete(id)
    return { status: 'deleted' } as const
  })
}
