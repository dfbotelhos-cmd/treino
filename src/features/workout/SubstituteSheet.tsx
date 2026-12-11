import { useState } from 'react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import { ExerciseBrowser } from '../library/ExerciseBrowser'
import { MUSCLE_LABELS } from '../../lib/labels'
import type { Exercise } from '../../types/domain'

interface Props {
  originalId: string
  currentId: string
  exercises: ReadonlyMap<string, Exercise>
  onPick: (exerciseId: string) => void
  onClose: () => void
}

/** Substitutes registered for the exercise first (one tap), then the whole library. */
export function SubstituteSheet({ originalId, currentId, exercises, onPick, onClose }: Props) {
  const [browsing, setBrowsing] = useState(false)
  const original = exercises.get(originalId)
  const options = [
    ...(currentId !== originalId && original ? [original] : []),
    ...(original?.substituteIds ?? [])
      .map((id) => exercises.get(id))
      .filter((e): e is Exercise => Boolean(e) && e?.id !== currentId && !e?.archived),
  ]

  if (browsing) {
    return (
      <Sheet title="Escolher outro exercício" onClose={onClose}>
        <ExerciseBrowser
          exercises={[...exercises.values()].filter((e) => e.id !== currentId)}
          onSelect={(e) => onPick(e.id)}
        />
      </Sheet>
    )
  }

  return (
    <Sheet title="Trocar exercício" onClose={onClose}>
      <p className="mb-3 text-zinc-400">Só neste treino. A ficha continua igual.</p>
      {options.length ? (
        <ul className="mb-4 space-y-2">
          {options.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => onPick(e.id)}
                className="w-full rounded-xl bg-zinc-900 p-4 text-left active:bg-zinc-800"
              >
                <span className="block text-lg font-semibold">
                  {e.id === originalId ? `Voltar para ${e.name}` : e.name}
                </span>
                <span className="text-sm text-zinc-400">{MUSCLE_LABELS[e.primaryMuscle]}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-4 text-zinc-400">Nenhum substituto cadastrado para este exercício.</p>
      )}
      <Button className="w-full" onClick={() => setBrowsing(true)}>
        Outro da biblioteca…
      </Button>
    </Sheet>
  )
}
