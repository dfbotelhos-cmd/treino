import { useState } from 'react'
import { Sheet } from '../../../components/ui/Sheet'
import { Button } from '../../../components/ui/Button'
import { ExerciseBrowser } from '../../library/ExerciseBrowser'
import type { Exercise } from '../../../types/domain'

interface Props {
  exercises: Exercise[]
  /** Exercises already in the ficha (marked in the list). */
  inFicha: ReadonlySet<string>
  /** Puts the exercise in the ficha, or takes it out if it is already there. */
  onToggle: (exercise: Exercise) => void
  onClose: () => void
}

/**
 * Tap to put in the ficha (several in a row, in the order of the workout); tap again to take it out, so the
 * same exercise never goes in twice. Séries, reps and rest come with a usual start and are changed in the ficha.
 */
export function AddExerciseSheet({ exercises, inFicha, onToggle, onClose }: Props) {
  const [last, setLast] = useState<{ name: string; added: boolean } | null>(null)
  const count = inFicha.size

  return (
    <Sheet title="Adicionar exercícios" onClose={onClose}>
      <p role="status" className="mb-3 min-h-6 text-sm text-zinc-300">
        {last
          ? `${last.added ? '✓' : '✕'} ${last.name} ${last.added ? 'entrou na' : 'saiu da'} ficha (${count} na ficha).`
          : 'Toque nos exercícios na ordem em que vai fazer. Tocar de novo tira da ficha.'}
      </p>
      <ExerciseBrowser
        exercises={exercises}
        marked={inFicha}
        onSelect={(e) => {
          setLast({ name: e.name, added: !inFicha.has(e.id) })
          onToggle(e)
        }}
      />
      <div className="sticky bottom-0 -mx-4 mt-3 bg-zinc-950 px-4 py-2">
        <Button variant="primary" className="w-full" onClick={onClose}>
          {last ? `Pronto (${count} na ficha)` : 'Voltar para a ficha'}
        </Button>
      </div>
    </Sheet>
  )
}
