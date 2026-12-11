import type { SetLog } from '../../types/domain'

interface Props {
  sets: (SetLog | null)[]
  current: number | null
  onSelect: (setIndex: number) => void
}

const kg = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })

/** One chip per planned set: done (✓ load×reps), current (ring), pending. Tap to edit/do another set. */
export function SetChips({ sets, current, onSelect }: Props) {
  return (
    <ol className="mb-4 flex gap-2 overflow-x-auto pb-1" aria-label="Séries">
      {sets.map((s, k) => {
        const isCurrent = k === current
        return (
          <li key={k} className="shrink-0">
            <button
              type="button"
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={s ? `Série ${k + 1}: ${kg(s.weightKg)} kg × ${s.reps}` : `Série ${k + 1}`}
              onClick={() => onSelect(k)}
              className={`min-h-12 min-w-16 rounded-xl px-3 text-sm font-semibold ${
                s ? 'bg-accent/15 text-accent' : 'bg-zinc-800 text-zinc-300'
              } ${isCurrent ? 'ring-2 ring-zinc-50' : ''}`}
            >
              {s ? `✓ ${kg(s.weightKg)}×${s.reps}` : `Série ${k + 1}`}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
