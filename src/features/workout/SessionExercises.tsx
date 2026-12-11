import type { Exercise, Session } from '../../types/domain'
import { doneSets, formatPerformance } from '../../lib/performance'

/** What was done in each exercise of a workout: "3×10 com 20 kg". */
export function SessionExercises({ session, exercises }: { session: Session; exercises: ReadonlyMap<string, Exercise> }) {
  const nameOf = (id: string) => exercises.get(id)?.name ?? 'Exercício'
  return (
    <ul className="divide-y divide-zinc-800 rounded-2xl bg-zinc-900 px-4">
      {session.entries.map((e) => {
        const sets = doneSets(e)
        return (
          <li key={e.templateItemId} className="py-3">
            <span className="block font-medium">{nameOf(e.exerciseId)}</span>
            {e.substitutedFromId && (
              <span className="block text-xs text-zinc-400">no lugar de {nameOf(e.substitutedFromId)}</span>
            )}
            <span className={`text-sm ${sets.length ? 'text-zinc-300' : 'text-zinc-400'}`}>
              {sets.length ? formatPerformance(sets) : 'não feito'}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
