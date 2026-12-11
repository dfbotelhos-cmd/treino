import { useState } from 'react'
import { Sheet } from '../../../components/ui/Sheet'
import { Button } from '../../../components/ui/Button'
import { TextField } from '../../../components/ui/TextField'
import { ExerciseBrowser } from '../../library/ExerciseBrowser'
import { newItemFor } from '../../../lib/templateOps'
import { formatRest } from '../../../lib/format'
import type { Exercise, TemplateItem } from '../../../types/domain'

interface Props {
  exercises: Exercise[]
  onAdd: (item: TemplateItem) => void
  onClose: () => void
}

/** Pick an exercise, then say why it is in the template (required) before adding. */
export function AddExerciseSheet({ exercises, onAdd, onClose }: Props) {
  const [picked, setPicked] = useState<Exercise | null>(null)
  const [why, setWhy] = useState('')

  if (!picked) {
    return (
      <Sheet title="Adicionar exercício" onClose={onClose}>
        <ExerciseBrowser exercises={exercises} onSelect={setPicked} />
      </Sheet>
    )
  }

  const preview = newItemFor(picked, why)
  return (
    <Sheet title={picked.name} onClose={onClose}>
      <p className="mb-4 text-zinc-300">
        Começa com {preview.sets}×{preview.repMin}–{preview.repMax} e {formatRest(preview.restSec)} de descanso (
        {picked.isCompound ? 'composto' : 'isolador'}). Você ajusta depois.
      </p>
      <TextField
        label="Por quê esse exercício está aqui?"
        value={why}
        onChange={setWhy}
        multiline
        required
        placeholder="Ex.: ombro lateral = ombros largos"
      />
      <div className="mt-4 flex gap-2">
        <Button className="flex-1" onClick={() => setPicked(null)}>
          Voltar
        </Button>
        <Button
          variant="primary"
          className="flex-1"
          disabled={!why.trim()}
          onClick={() => onAdd(newItemFor(picked, why.trim()))}
        >
          Adicionar
        </Button>
      </div>
    </Sheet>
  )
}
