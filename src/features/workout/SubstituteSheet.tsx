import { useState } from 'react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import { Toggle } from '../../components/ui/Toggle'
import { ExerciseBrowser } from '../library/ExerciseBrowser'
import { MUSCLE_LABELS } from '../../lib/labels'
import type { Exercise } from '../../types/domain'

interface Props {
  originalId: string
  currentId: string
  exercises: ReadonlyMap<string, Exercise>
  /** false when the template no longer exists. */
  canSaveToTemplate: boolean
  onPick: (exerciseId: string, saveToTemplate: boolean) => void
  onClose: () => void
}

/**
 * Substitutes registered for the exercise first (one tap), then the whole library.
 * Optionally the swap is saved in the template ("vale nos próximos treinos").
 */
export function SubstituteSheet({ originalId, currentId, exercises, canSaveToTemplate, onPick, onClose }: Props) {
  const [browsing, setBrowsing] = useState(false)
  const [save, setSave] = useState(false)
  const pick = (id: string) => onPick(id, save && canSaveToTemplate && id !== originalId)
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
          onSelect={(e) => pick(e.id)}
        />
      </Sheet>
    )
  }

  return (
    <Sheet title="Trocar exercício" onClose={onClose}>
      {canSaveToTemplate && (
        <div className="mb-3 rounded-xl bg-zinc-900 p-3">
          <Toggle
            label="Salvar a troca na ficha"
            hint={
              save
                ? 'Vale também nos próximos treinos. Depois revise o "por quê" em Fichas.'
                : 'Desligado: só neste treino, a ficha continua igual.'
            }
            checked={save}
            onChange={setSave}
          />
        </div>
      )}
      {options.length ? (
        <ul className="mb-4 space-y-2">
          {options.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => pick(e.id)}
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
