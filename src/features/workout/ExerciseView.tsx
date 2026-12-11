import { useLastPerformance } from '../../db/hooks'
import { formatRest } from '../../lib/format'
import { formatKg, formatPerformance } from '../../lib/performance'
import type { Exercise, SessionEntry, Settings, TemplateItem } from '../../types/domain'
import { SetChips } from './SetChips'
import { SetForm } from './SetForm'

interface Props {
  entry: SessionEntry
  item: TemplateItem
  exercise: Exercise | undefined
  originalName: string | undefined
  setIndex: number
  supersetInfo: string | null
  settings: Settings
  onConfirm: (values: { weightKg: number; reps: number }) => void
  onSelectSet: (setIndex: number) => void
  onSubstitute: () => void
  onNote: () => void
}

export function ExerciseView(props: Props) {
  const { entry, item, exercise, setIndex, settings } = props
  const last = useLastPerformance(entry.exerciseId)
  const step = exercise ? settings.loadIncrements[exercise.equipment] : 2.5
  const lastTopWeight = last?.length ? Math.max(...last.map((s) => s.weightKg)) : undefined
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
        {item.lastSetToFailure && setIndex === entry.sets.length - 1 ? ' (pode ir à falha)' : ''}
      </p>

      <dl className="my-3 grid gap-1 rounded-2xl bg-zinc-900 p-3 text-base">
        <div className="flex gap-2">
          <dt className="text-zinc-400">Última vez:</dt>
          <dd className="font-semibold">{last === undefined ? '…' : last ? formatPerformance(last) : 'primeira vez'}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-zinc-400">Meta de hoje:</dt>
          <dd className="font-semibold">
            {item.sets}×{item.repMin}–{item.repMax}
            {lastTopWeight !== undefined ? ` com ${formatKg(lastTopWeight)}` : ''} · descanso{' '}
            {formatRest(item.restSec)}
          </dd>
        </div>
      </dl>

      <SetChips sets={entry.sets} current={setIndex} onSelect={props.onSelectSet} />

      {last !== undefined && (
        <SetForm
          key={`${entry.templateItemId}-${entry.exerciseId}-${setIndex}`}
          entry={entry}
          setIndex={setIndex}
          item={item}
          last={last}
          weightStep={step}
          onConfirm={props.onConfirm}
        />
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={props.onSubstitute}
          disabled={started}
          className="min-h-12 rounded-xl bg-zinc-800 disabled:opacity-40"
        >
          Trocar exercício
        </button>
        <button type="button" onClick={props.onNote} className="min-h-12 rounded-xl bg-zinc-800">
          {entry.note ? '📝 Nota ✓' : '📝 Nota'}
        </button>
      </div>
      {started && <p className="mt-1 text-xs text-zinc-500">Troca só antes da 1ª série (as feitas ficam com o exercício certo).</p>}
      {entry.note && <p className="mt-2 rounded-xl bg-zinc-900 p-3 text-zinc-300">{entry.note}</p>}

      <details className="mt-3 rounded-xl bg-zinc-900 p-3">
        <summary className="min-h-8 cursor-pointer font-medium">Técnica e por quê</summary>
        <p className="mt-2 text-zinc-300">{exercise?.techniqueNotes}</p>
        {item.notes && <p className="mt-2 text-zinc-300">{item.notes}</p>}
        <p className="mt-2 text-zinc-400">Por quê: {item.why}</p>
      </details>
    </article>
  )
}
