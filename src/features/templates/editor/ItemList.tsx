import { useEffect, useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { groupIntoBlocks } from '../../../lib/time'
import {
  makeSuperset,
  moveBlock,
  removeItem,
  swapInsideSuperset,
  unmakeSuperset,
  updateItem,
} from '../../../lib/templateOps'
import type { Exercise, TemplateItem } from '../../../types/domain'
import { ItemCard, type SupersetRole } from './ItemCard'

interface Props {
  items: TemplateItem[]
  exercises: ReadonlyMap<string, Exercise>
  errors: Record<string, string[]>
  onItemsChange: (update: (items: readonly TemplateItem[]) => TemplateItem[]) => void
}

/** How long "Desfazer" stays after taking an exercise out. */
const UNDO_MS = 10_000

export function ItemList({ items, exercises, errors, onItemsChange }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  // ✕ takes the exercise out at once (no question); a mistaken tap is undone here.
  const [undo, setUndo] = useState<{ before: TemplateItem[]; name: string } | null>(null)
  const blocks = groupIntoBlocks(items)

  useEffect(() => {
    if (!undo) return
    const timer = setTimeout(() => setUndo(null), UNDO_MS)
    return () => clearTimeout(timer)
  }, [undo])

  // Any other change ends the undo (it would bring back the old list).
  const change = (update: (items: readonly TemplateItem[]) => TemplateItem[]) => {
    setUndo(null)
    onItemsChange(update)
  }
  const undoVisible = undo !== null && items.length === undo.before.length - 1

  const undoBar = undo && undoVisible && (
    <div
      role="status"
      className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-xl items-center gap-3 px-4"
    >
      <p className="flex min-h-12 flex-1 items-center gap-3 rounded-xl bg-zinc-800 pl-4 shadow-lg">
        <span className="flex-1">{undo.name} saiu da ficha.</span>
        <Button
          variant="ghost"
          onClick={() => {
            onItemsChange(() => undo.before)
            setUndo(null)
          }}
        >
          Desfazer
        </Button>
      </p>
    </div>
  )

  if (!items.length) {
    return (
      <>
        <p className="rounded-xl border border-dashed border-zinc-700 p-4 text-zinc-300">
          Ficha vazia. Toque em <strong>+ Adicionar exercícios</strong> e escolha na lista (dá para filtrar por músculo).
        </p>
        {undoBar}
      </>
    )
  }

  const renderCard = (item: TemplateItem, blockIndex: number, role: SupersetRole) => {
    const position = items.findIndex((i) => i.id === item.id) + 1
    const next = blocks[blockIndex + 1]
    const isSingle = role === 'none'
    const nextIsSingle = next?.length === 1 && !next[0]?.supersetGroupId
    return (
      <ItemCard
        key={item.id}
        item={item}
        position={position}
        exercise={exercises.get(item.exerciseId)}
        role={role}
        errors={errors[item.id] ?? []}
        expanded={expandedId === item.id}
        canMoveUp={blockIndex > 0}
        canMoveDown={blockIndex < blocks.length - 1}
        canPairWithNext={isSingle && nextIsSingle}
        onToggle={() => setExpandedId(expandedId === item.id ? null : item.id)}
        onChange={(patch) => change((list) => updateItem(list, item.id, patch))}
        onMove={(dir) => change((list) => moveBlock(list, item.id, dir))}
        onPairWithNext={() => {
          const other = next?.[0]
          if (other) change((list) => makeSuperset(list, item.id, other.id))
        }}
        onRemove={() => {
          setUndo({ before: [...items], name: exercises.get(item.exerciseId)?.name ?? 'Exercício' })
          onItemsChange((list) => removeItem(list, item.id))
        }}
      />
    )
  }

  return (
    <>
      {items.length > 1 && (
        <p className="mb-2 text-sm text-zinc-400">Esta é a ordem do treino. Use ↑ e ↓ para mudar e ✕ para tirar.</p>
      )}
      <ol className="space-y-3">
        {blocks.map((block, blockIndex) => {
          const first = block[0]
          const second = block[1]
          if (!first) return null
          const groupId = first.supersetGroupId
          if (!groupId || !second) {
            return <li key={first.id}>{renderCard(first, blockIndex, 'none')}</li>
          }
          return (
            <li key={groupId} className="rounded-2xl border-l-4 border-accent pl-2">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold uppercase tracking-wide text-accent">Superset</span>
                <Button variant="ghost" onClick={() => change((list) => swapInsideSuperset(list, groupId))}>
                  Inverter ordem
                </Button>
                <Button variant="ghost" onClick={() => change((list) => unmakeSuperset(list, groupId))}>
                  Separar
                </Button>
              </div>
              <div className="space-y-2">
                {renderCard(first, blockIndex, 'first')}
                {renderCard(second, blockIndex, 'second')}
              </div>
            </li>
          )
        })}
      </ol>
      {undoBar}
    </>
  )
}
