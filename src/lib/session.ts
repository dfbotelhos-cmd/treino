import type { Session, SessionEntry, SetLog, WorkoutTemplate } from '../types/domain'
import { buildSteps, nextUndoneStepIndex, stepIndexOf } from './workoutFlow'

/* Pure session transitions. Each returns a new Session (never mutates). */

function withExerciseIds(session: Session): Session {
  const ids = new Set(session.entries.filter((e) => e.sets.some(Boolean)).map((e) => e.exerciseId))
  return { ...session, exerciseIds: [...ids] }
}

export function createSession(template: WorkoutTemplate, now: number, id: string): Session {
  const snapshot = structuredClone(template)
  const entries: SessionEntry[] = snapshot.items.map((item) => ({
    templateItemId: item.id,
    exerciseId: item.exerciseId,
    note: '',
    sets: Array.from({ length: item.sets }, () => null),
  }))
  const first = buildSteps(snapshot.items)[0]
  return {
    id,
    templateId: template.id,
    templateSnapshot: snapshot,
    startedAt: now,
    status: 'inProgress',
    isDeload: false,
    entries,
    exerciseIds: [],
    position: { entryIndex: first?.entryIndex ?? 0, setIndex: first?.setIndex ?? 0 },
    notes: '',
  }
}

function replaceEntry(session: Session, entryIndex: number, entry: SessionEntry): Session {
  const entries = session.entries.map((e, i) => (i === entryIndex ? entry : e))
  return withExerciseIds({ ...session, entries })
}

/**
 * Records a set. Moves to the next set not done yet and starts the rest timer.
 * Correcting a set that was already done does not move or start a rest.
 */
export function logSet(
  session: Session,
  entryIndex: number,
  setIndex: number,
  values: Pick<SetLog, 'weightKg' | 'reps'>,
  now: number,
): Session {
  const entry = session.entries[entryIndex]
  if (!entry || setIndex < 0 || setIndex >= entry.sets.length) return session
  const wasDone = Boolean(entry.sets[setIndex])
  const sets = [...entry.sets]
  sets[setIndex] = { weightKg: values.weightKg, reps: values.reps, doneAt: now }
  const logged = replaceEntry(session, entryIndex, { ...entry, sets })
  if (wasDone) return logged

  const steps = buildSteps(session.templateSnapshot.items)
  const index = stepIndexOf(steps, entryIndex, setIndex)
  const nextIndex = nextUndoneStepIndex(steps, logged, index)
  const next = steps[nextIndex]
  const rest = steps[index]?.restAfterSec ?? 0
  const result: Session = {
    ...logged,
    position: next ? { entryIndex: next.entryIndex, setIndex: next.setIndex } : logged.position,
  }
  if (next && rest > 0) result.restEndsAt = now + rest * 1000
  else delete result.restEndsAt
  return result
}

export function jumpTo(session: Session, entryIndex: number, setIndex: number): Session {
  const entry = session.entries[entryIndex]
  if (!entry || setIndex < 0 || setIndex >= entry.sets.length) return session
  return { ...session, position: { entryIndex, setIndex } }
}

/** Goes to the first set not done of an exercise (or its first set if all done). */
export function jumpToExercise(session: Session, entryIndex: number): Session {
  const entry = session.entries[entryIndex]
  if (!entry) return session
  const firstOpen = entry.sets.findIndex((s) => !s)
  return jumpTo(session, entryIndex, firstOpen === -1 ? 0 : firstOpen)
}

export function adjustRest(session: Session, deltaSec: number, now: number): Session {
  if (session.restEndsAt === undefined) return session
  return { ...session, restEndsAt: Math.max(now, session.restEndsAt + deltaSec * 1000) }
}

export function skipRest(session: Session): Session {
  if (session.restEndsAt === undefined) return session
  const next = { ...session }
  delete next.restEndsAt
  return next
}

/**
 * Swaps the exercise of an entry for this session only (the template is untouched).
 * Only before its first set, so logged sets always belong to the exercise really done.
 * Choosing the original exercise again undoes the swap.
 */
export function substituteExercise(session: Session, entryIndex: number, exerciseId: string): Session {
  const entry = session.entries[entryIndex]
  if (!entry || entry.sets.some(Boolean) || entry.exerciseId === exerciseId) return session
  const original = entry.substitutedFromId ?? entry.exerciseId
  const next: SessionEntry = { ...entry, exerciseId }
  if (exerciseId === original) delete next.substitutedFromId
  else next.substitutedFromId = original
  return replaceEntry(session, entryIndex, next)
}

export function setEntryNote(session: Session, entryIndex: number, note: string): Session {
  const entry = session.entries[entryIndex]
  if (!entry) return session
  return replaceEntry(session, entryIndex, { ...entry, note })
}

export function finishSession(session: Session, now: number): Session {
  const done = withExerciseIds({ ...session, status: 'finished', finishedAt: now })
  delete done.restEndsAt
  return done
}
