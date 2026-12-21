import { useState } from 'react'
import { Sheet } from '../../../components/ui/Sheet'
import { Button } from '../../../components/ui/Button'
import { ExerciseBrowser } from '../../library/ExerciseBrowser'
import { newItemFor } from '../../../lib/templateOps'
import type { Exercise, TemplateItem } from '../../../types/domain'

interface Props {
  exercises: Exercise[]
  /** Exercises already in the ficha (marked in the list). */
  inFicha: ReadonlySet<string>
  onAdd: (item: TemplateItem) => void
  onClose: () => void
}

/** Tap to add (several in a row); séries, reps and rest come with a usual start and are changed in the ficha. */
export function AddExerciseSheet({ exercises, inFicha, onAdd, onClose }: Props) {
  const [added, setAdded] = useState<string[]>([])

  return (
    <Sheet title="Adicionar exercícios" onClose={onClose}>
      <p role="status" className="mb-3 min-h-6 text-sm text-zinc-300">
        {added.length
          ? `✓ ${added.at(-1)} adicionado${added.length > 1 ? ` (${added.length} agora)` : ''}`
          : 'Toque nos exercícios na ordem em que vai fazer. Depois dá para mudar a ordem com ↑ e ↓.'}
      </p>
      <ExerciseBrowser
        exercises={exercises}
        marked={inFicha}
        onSelect={(e) => {
          onAdd(newItemFor(e))
          setAdded((a) => [...a, e.name])
        }}
      />
      <div className="sticky bottom-0 -mx-4 mt-3 bg-zinc-950 px-4 py-2">
        <Button variant="primary" className="w-full" onClick={onClose}>
          {added.length ? `Pronto (${added.length})` : 'Voltar para a ficha'}
        </Button>
      </div>
    </Sheet>
  )
}
