import { exerciseHistory, suggestProgression, type ProgressionSuggestion } from '../../lib/progression'
import type { Exercise, Session, Settings } from '../../types/domain'

interface Props {
  session: Session
  /** Finished sessions before this one, newest first. */
  history: readonly Session[]
  exercises: ReadonlyMap<string, Exercise>
  settings: Settings
}

/** After the workout: which loads go up or down next time (double progression), with the reason. */
export function NextTimeList({ session, history, exercises, settings }: Props) {
  if (session.isDeload) {
    return <p className="text-zinc-400">Semana de deload: na próxima semana as cargas voltam ao normal.</p>
  }
  const all = [session, ...history]
  const changes: { id: string; name: string; suggestion: ProgressionSuggestion }[] = []
  session.entries.forEach((entry, i) => {
    const item = session.templateSnapshot.items[i]
    const exercise = exercises.get(entry.exerciseId)
    if (!item || !exercise || !entry.sets.some(Boolean)) return
    const suggestion = suggestProgression(
      exerciseHistory(all, entry.exerciseId),
      item,
      settings.loadIncrements[exercise.equipment],
    )
    if (suggestion.kind === 'increase' || suggestion.kind === 'decrease') {
      changes.push({ id: `${entry.templateItemId}-${entry.exerciseId}`, name: exercise.name, suggestion })
    }
  })

  if (!changes.length) {
    return <p className="text-zinc-400">Mantenha as cargas e busque +1 rep por série.</p>
  }
  return (
    <ul className="space-y-2">
      {changes.map(({ id, name, suggestion }) => (
        <li key={id} className="rounded-xl bg-zinc-900 p-3">
          <span className={suggestion.kind === 'increase' ? 'text-accent' : 'text-warn'}>
            {suggestion.kind === 'increase' ? '↑' : '↓'}
          </span>{' '}
          <strong>{name}</strong>
          <p className="text-sm text-zinc-300">{suggestion.reason}</p>
        </li>
      ))}
    </ul>
  )
}
