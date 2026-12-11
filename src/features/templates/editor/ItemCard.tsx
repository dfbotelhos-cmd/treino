import { Button } from '../../../components/ui/Button'
import { formatRest } from '../../../lib/format'
import type { Exercise, TemplateItem } from '../../../types/domain'
import { ItemFields } from './ItemFields'

export type SupersetRole = 'none' | 'first' | 'second'

interface Props {
  item: TemplateItem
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
      <button
        type="button"
        aria-expanded={expanded}
        onClick={props.onToggle}
        className="w-full p-3 text-left"
      >
        <span className="block text-lg font-semibold">{name}</span>
        <span className="block text-zinc-300">
          {item.sets}×{item.repMin}–{item.repMax} · {restText} · RIR {item.rirMin}–{item.rirMax}
        </span>
        {item.why.trim() ? (
          <span className="mt-1 block text-sm text-zinc-400">{item.why}</span>
        ) : (
          <span className="mt-1 block text-sm text-danger">Falta o "por quê"</span>
        )}
      </button>

      {expanded && (
        <div className="border-t border-zinc-800 px-3 pb-3">
          <ItemFields
            item={item}
            restHidden={role === 'first'}
            restLabel={role === 'second' ? 'Descanso após o par' : 'Descanso'}
            onChange={props.onChange}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button aria-label={`Subir ${name}`} disabled={!props.canMoveUp} onClick={() => props.onMove(-1)}>
              ↑
            </Button>
            <Button aria-label={`Descer ${name}`} disabled={!props.canMoveDown} onClick={() => props.onMove(1)}>
              ↓
            </Button>
            {props.canPairWithNext && <Button onClick={props.onPairWithNext}>Superset com o próximo</Button>}
            <Button variant="danger" onClick={props.onRemove}>
              Remover
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
