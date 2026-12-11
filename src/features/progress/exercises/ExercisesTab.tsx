import { Link } from 'react-router'
import type { Exercise, Session } from '../../../types/domain'
import { exercisesWithHistory } from '../../../lib/exerciseStats'
import { formatShortDate } from '../../../lib/format'
import { formatKg } from '../../../lib/performance'
import { EmptyState } from '../StatTile'

/** Exercises with history, most recent first; each opens its chart and table. */
export function ExercisesTab({ sessions, exercises }: { sessions: Session[]; exercises: Map<string, Exercise> }) {
  const list = exercisesWithHistory(sessions)
  if (!list.length) return <EmptyState>Finalize um treino para ver a evolução de cada exercício.</EmptyState>
  return (
    <ul className="space-y-2">
      {list.map((e) => (
        <li key={e.exerciseId}>
          <Link
            to={`/progresso/exercicios/${e.exerciseId}`}
            className="flex min-h-16 items-center justify-between gap-3 rounded-2xl bg-zinc-900 px-4 py-3 active:bg-zinc-800"
          >
            <span className="min-w-0">
              <span className="block truncate font-semibold">{exercises.get(e.exerciseId)?.name ?? 'Exercício'}</span>
              <span className="text-sm text-zinc-400">
                {e.sessions} {e.sessions === 1 ? 'treino' : 'treinos'} · último {formatShortDate(new Date(e.lastAt))}
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block font-semibold tabular-nums">
                {e.maxWeightKg > 0 ? formatKg(e.maxWeightKg) : '—'}
              </span>
              <span className="text-xs text-zinc-400">carga máx.</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
