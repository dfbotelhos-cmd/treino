import { useId, useState } from 'react'
import { MUSCLE_GROUPS, type Exercise, type MuscleGroup } from '../../types/domain'
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '../../lib/labels'
import { matchesSearch } from '../../lib/text'

interface Props {
  exercises: Exercise[]
  /** Shown with "✓ na ficha" (already chosen; tapping it again takes it out). */
  marked?: ReadonlySet<string>
  onSelect: (exercise: Exercise) => void
}

/** Search + muscle filter over the library. Filter matches the primary muscle. */
export function ExerciseBrowser({ exercises, marked, onSelect }: Props) {
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState<MuscleGroup | null>(null)
  const searchId = useId()

  const visible = exercises
    .filter((e) => !e.archived)
    .filter((e) => (muscle ? e.primaryMuscle === muscle : true))
    .filter((e) => matchesSearch(e.name, query))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

  return (
    <div>
      <label htmlFor={searchId} className="sr-only">
        Buscar exercício
      </label>
      <input
        id={searchId}
        type="search"
        placeholder="Buscar exercício…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="mb-3 min-h-12 w-full rounded-xl bg-zinc-800 px-4 text-base outline-none focus:ring-2 focus:ring-accent"
      />
      <div role="group" aria-label="Filtrar por músculo" className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={muscle === null} onClick={() => setMuscle(null)}>
          Todos
        </Chip>
        {MUSCLE_GROUPS.map((m) => (
          <Chip key={m} active={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>
            {MUSCLE_LABELS[m]}
          </Chip>
        ))}
      </div>
      <p className="mb-2 text-sm text-zinc-400">{visible.length} exercícios</p>
      <ul className="space-y-2">
        {visible.map((e) => {
          const isMarked = marked?.has(e.id) ?? false
          return (
            <li key={e.id}>
              <button
                type="button"
                aria-pressed={marked ? isMarked : undefined}
                onClick={() => onSelect(e)}
                className={`w-full rounded-xl p-3 text-left ${
                  isMarked ? 'bg-accent/15 ring-1 ring-accent' : 'bg-zinc-900 active:bg-zinc-800'
                }`}
              >
                <span className="flex items-center justify-between gap-2 text-lg font-semibold">
                  {e.name}
                  {isMarked && <span className="shrink-0 text-sm font-medium text-accent">✓ na ficha</span>}
                </span>
                <span className="block text-sm text-zinc-400">
                  {MUSCLE_LABELS[e.primaryMuscle]} · {EQUIPMENT_LABELS[e.equipment]}
                  {e.isCompound ? ' · composto' : ' · isolador'}
                  {isMarked && <span className="text-accent"> · toque para tirar</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-12 shrink-0 rounded-full px-4 text-sm font-medium ${
        active ? 'bg-accent text-zinc-950' : 'bg-zinc-800 text-zinc-200'
      }`}
    >
      {children}
    </button>
  )
}
