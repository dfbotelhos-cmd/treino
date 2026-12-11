/* Test helpers: minimal sessions and exercises (only the fields progress math reads). */
import type { Exercise, MuscleGroup, Session, SetLog } from '../types/domain'

/** Local time; month is 1-based. */
export const at = (y: number, m: number, d: number, h = 8) => new Date(y, m - 1, d, h).getTime()

export function exercise(id: string, primaryMuscle: MuscleGroup, secondaryMuscles: MuscleGroup[] = []): Exercise {
  return {
    id,
    name: id,
    primaryMuscle,
    secondaryMuscles,
    equipment: 'machine',
    isCompound: secondaryMuscles.length > 0,
    isUnilateral: false,
    techniqueNotes: '',
    defaultExecSecondsPerSet: 40,
    substituteIds: [],
  }
}

/** sets: [weightKg, reps] per done set; null = a planned set that wasn't done. */
export function session(
  id: string,
  startedAt: number,
  entries: Record<string, ([number, number] | null)[]>,
  extra: Partial<Session> = {},
): Session {
  return {
    id,
    templateId: 't',
    templateSnapshot: { id: 't', name: 'Treino', order: 0, items: [] },
    startedAt,
    finishedAt: startedAt + 3_600_000,
    status: 'finished',
    isDeload: false,
    entries: Object.entries(entries).map(([exerciseId, sets]) => ({
      templateItemId: exerciseId,
      exerciseId,
      note: '',
      sets: sets.map((s, i): SetLog | null => (s ? { weightKg: s[0], reps: s[1], doneAt: startedAt + i } : null)),
    })),
    exerciseIds: Object.keys(entries),
    position: { entryIndex: 0, setIndex: 0 },
    notes: '',
    ...extra,
  }
}
