import { useExerciseSessions } from '../../db/hooks'
import { lastPerformance } from '../../lib/performance'
import type { Exercise, SessionEntry, Settings, TemplateItem } from '../../types/domain'
import { LastTimeCard } from './LastTimeCard'
import { SetChips } from './SetChips'
import { SetForm } from './SetForm'

interface Props {
  entry: SessionEntry
  item: TemplateItem
  exercise: Exercise | undefined
  originalName: string | undefined
  setIndex: number
  supersetInfo: string | null
  isDeload: boolean
  settings: Settings
  onConfirm: (values: { weightKg: number; reps: number }) => void
  onSelectSet: (setIndex: number) => void
  onSubstitute: () => void
  onSets: () => void
  onNote: () => void
}

export function ExerciseView(props: Props) {
  const { entry, item, exercise, setIndex, settings } = props
  const sessions = useExerciseSessions(entry.exerciseId)
  const step = exercise ? settings.loadIncrements[exercise.equipment] : 2.5
  const last = sessions ? (lastPerformance(sessions, entry.exerciseId) ?? null) : undefined
  // Never done: the load told in the old first questions, if any (only for the planned exercise, not a substitute).
  const firstKg = !last && entry.exerciseId === item.exerciseId ? (item.startKg ?? null) : null
  const started = entry.sets.some(Boolean)

  return (
    <article>
      {props.supersetInfo && (
        <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-accent">{props.supersetInfo}</p>
      )}
      <h2 className="text-3xl font-bold leading-tight">{exercise?.name ?? 'Exercício'}</h2>
      {props.originalName && <p className="text-sm text-warn">No lugar de {props.originalName}</p>}
      <p className="mt-1 text-lg text-zinc-300">
        Série {setIndex + 1} de {entry.sets.length} · {item.repMin}–{item.repMax} reps · RIR {item.rirMin}–
        {item.rirMax}
        {item.lastSetToFailure && !props.isDeload && setIndex === entry.sets.length - 1 ? ' (pode ir à falha)' : ''}
      </p>

      <LastTimeCard last={last} />

      <SetChips sets={entry.sets} current={setIndex} onSelect={props.onSelectSet} />

      {last !== undefined && (
        <SetForm
          key={`${entry.templateItemId}-${entry.exerciseId}-${setIndex}`}
          entry={entry}
          setIndex={setIndex}
          item={item}
          last={last}
          targetWeightKg={firstKg}
          weightStep={step}
          onConfirm={props.onConfirm}
        />
      )}

      <div className="mt-3 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={props.onSubstitute}
          disabled={started}
          className="min-h-12 rounded-xl bg-zinc-800 disabled:opacity-40"
        >
          Trocar
        </button>
        <button type="button" onClick={props.onSets} className="min-h-12 rounded-xl bg-zinc-800">
          Séries
        </button>
        <button type="button" onClick={props.onNote} className="min-h-12 rounded-xl bg-zinc-800">
          {entry.note ? 'Nota ✓' : 'Nota'}
        </button>
      </div>
      {started && <p className="mt-1 text-sm text-zinc-400">Troca só antes da 1ª série (as feitas ficam com o exercício certo).</p>}
      {entry.note && <p className="mt-2 rounded-xl bg-zinc-900 p-3 text-zinc-300">{entry.note}</p>}

      <details className="mt-3 rounded-xl bg-zinc-900 px-3 open:pb-3">
        <summary className="cursor-pointer py-3 font-medium">Técnica</summary>
        <p className="mt-2 text-zinc-300">{exercise?.techniqueNotes}</p>
        {item.notes && <p className="mt-2 text-zinc-300">{item.notes}</p>}
        {item.why && <p className="mt-2 text-zinc-400">Por quê: {item.why}</p>}
      </details>
    </article>
  )
}
