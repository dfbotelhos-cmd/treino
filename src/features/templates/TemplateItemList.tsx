import type { Exercise, TemplateItem } from '../../types/domain'
import { formatRest as restLabel } from '../../lib/format'

interface Props {
  items: TemplateItem[]
  exercises: Map<string, Exercise>
}

export function TemplateItemList({ items, exercises }: Props) {
  return (
    <ol className="space-y-2">
      {items.map((item, index) => {
        const exercise = exercises.get(item.exerciseId)
        const prevGroup = items[index - 1]?.supersetGroupId
        const isSupersetStart = item.supersetGroupId !== undefined && item.supersetGroupId !== prevGroup
        return (
          <li key={item.id}>
            {isSupersetStart && (
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-accent">Superset</p>
            )}
            <div
              className={`rounded-xl bg-zinc-900 p-3 ${item.supersetGroupId ? 'border-l-4 border-accent' : ''}`}
            >
              <p className="text-lg font-semibold">{exercise?.name ?? item.exerciseId}</p>
              <p className="text-zinc-300">
                {item.sets}×{item.repMin}–{item.repMax} · descanso {restLabel(item.restSec)} · RIR{' '}
                {item.rirMin}–{item.rirMax}
              </p>
              {item.why && <p className="mt-1 text-sm text-zinc-400">{item.why}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
