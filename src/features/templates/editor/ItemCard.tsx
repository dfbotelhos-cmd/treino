import { Button } from '../../../components/ui/Button'
import { formatRest } from '../../../lib/format'
import type { Exercise, TemplateItem } from '../../../types/domain'
import { ItemFields } from './ItemFields'

export type SupersetRole = 'none' | 'first' | 'second'

interface Props {
  item: TemplateItem
  /** Place in the ficha (1 = first exercise). */
  position: number
  exercise: Exercise | undefined
  role: SupersetRole
  errors: string[]
  expanded: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  canPairWithNext: boolean
  onToggle: () => void
  onChange: (patch: Partial<Omit<TemplateItem, 'id'>>) => void
  onMove: (direction: -1 | 1) => void
  onPairWithNext: () => void
  onRemove: () => void
}

export function ItemCard(props: Props) {
  const { item, exercise, role, errors, expanded } = props
  const name = exercise?.name ?? 'Exercício removido'
  const restText = role === 'first' ? 'descanso após o par' : `descanso ${formatRest(item.restSec)}`

  return (
    <div className={`rounded-xl bg-zinc-900 ${errors.length ? 'ring-2 ring-danger' : ''}`}>
      <div className="flex">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={props.onToggle}
          className="flex min-w-0 flex-1 gap-3 p-3 text-left"
        >
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-sm font-bold text-accent"
          >
            {props.position}
          </span>
          <span className="min-w-0">
            <span className="block text-lg font-semibold">{name}</span>
            <span className="block text-zinc-300">
              {item.sets} séries · {item.repMin}–{item.repMax} reps · {restText}
            </span>
            {!expanded && <span className="mt-1 block text-sm text-zinc-500">Toque para mudar</span>}
          </span>
        </button>
        <button
          type="button"
          aria-label={`Tirar ${name} da ficha`}
          onClick={props.onRemove}
          className="flex w-12 shrink-0 items-center justify-center border-l border-zinc-800 text-xl text-zinc-400 active:bg-zinc-800 active:text-danger"
        >
          ✕
        </button>
        {/* Order: always at hand, one tap per place (a superset moves as a pair). */}
        <div className="flex shrink-0 flex-col border-l border-zinc-800">
          <button
            type="button"
            aria-label={`Subir ${name}`}
            disabled={!props.canMoveUp}
            onClick={() => props.onMove(-1)}
            className="flex h-12 w-12 flex-1 items-center justify-center text-xl text-zinc-200 active:bg-zinc-800 disabled:opacity-25"
          >
            ↑
          </button>
          <button
            type="button"
            aria-label={`Descer ${name}`}
            disabled={!props.canMoveDown}
            onClick={() => props.onMove(1)}
            className="flex h-12 w-12 flex-1 items-center justify-center border-t border-zinc-800 text-xl text-zinc-200 active:bg-zinc-800 disabled:opacity-25"
          >
            ↓
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-zinc-800 px-3 pb-3">
          <ItemFields
            item={item}
            restHidden={role === 'first'}
            restLabel={role === 'second' ? 'Descanso após o par' : 'Descanso'}
            onChange={props.onChange}
          />
          {props.canPairWithNext && (
            <div className="mt-3">
              <Button onClick={props.onPairWithNext}>Superset com o próximo</Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
