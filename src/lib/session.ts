import type { Session, SessionEntry, SetLog, WorkoutTemplate } from '../types/domain'
import { deloadSets } from './deload'
import { buildSteps, isStepDone, nextUndoneStepIndex, stepIndexOf } from './workoutFlow'

/* Pure session transitions. Each returns a new Session (never mutates). */

/** Most sets one exercise can have in a session. */
export const MAX_SETS = 10

function withExerciseIds(session: Session): Session {
  const ids = new Set(session.entries.filter((e) => e.sets.some(Boolean)).map((e) => e.exerciseId))
  return { ...session, exerciseIds: [...ids] }
}

/** A deload session does every exercise with half the sets (same loads). */
export function createSession(
  template: WorkoutTemplate,
  now: number,
  id: string,
  options: { deload?: boolean } = {},
): Session {
  const snapshot = structuredClone(template)
  if (options.deload) snapshot.items = snapshot.items.map((item) => ({ ...item, sets: deloadSets(item.sets) }))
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
    isDeload: Boolean(options.deload),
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

/**
 * Changes how many sets an exercise has in this session (adds empty sets or removes undone ones at the end).
 * Never removes a set already done. Keeps the current position on a set that exists, and after adding
 * sets to an exercise whose sets were all done, goes to the first new one.
 */
export function setEntrySetCount(session: Session, entryIndex: number, count: number): Session {
  const entry = session.entries[entryIndex]
  if (!entry) return session
  const lastDone = entry.sets.reduce((max, s, i) => (s ? i : max), -1)
  const n = Math.max(1, lastDone + 1, Math.min(MAX_SETS, Math.round(count)))
  if (n === entry.sets.length) return session

  const sets =
    n > entry.sets.length
      ? [...entry.sets, ...Array.from({ length: n - entry.sets.length }, () => null)]
      : entry.sets.slice(0, n)
  const items = session.templateSnapshot.items.map((item, i) => (i === entryIndex ? { ...item, sets: n } : item))
  const changed = replaceEntry({ ...session, templateSnapshot: { ...session.templateSnapshot, items } }, entryIndex, {
    ...entry,
    sets,
  })

  const { entryIndex: pe, setIndex: ps } = changed.position
  const posEntry = changed.entries[pe]
  const invalid = !posEntry || ps >= posEntry.sets.length
  const onDoneSetOfThis = pe === entryIndex && Boolean(posEntry?.sets[ps])
  if (!invalid && !onDoneSetOfThis) return changed

  const openHere = sets.findIndex((s) => !s)
  if (pe === entryIndex && openHere !== -1) return { ...changed, position: { entryIndex, setIndex: openHere } }
  if (!invalid) return changed
  const next = buildSteps(items).find((step) => !isStepDone(changed, step))
  return {
    ...changed,
    position: next
      ? { entryIndex: next.entryIndex, setIndex: next.setIndex }
      : { entryIndex: pe, setIndex: Math.max(0, (posEntry?.sets.length ?? 1) - 1) },
  }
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
