import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { TextField } from '../../../components/ui/TextField'
import { saveTemplate } from '../../../db/repos/templates'
import { estimateTemplateSeconds, formatMinutes } from '../../../lib/time'
import { toggleExercise } from '../../../lib/templateOps'
import { hasErrors, validateTemplate } from '../../../lib/validation'
import type { Exercise, TemplateItem, WorkoutTemplate } from '../../../types/domain'
import { AddExerciseSheet } from './AddExerciseSheet'
import { ItemList } from './ItemList'

interface Props {
  initial: WorkoutTemplate
  exercises: ReadonlyMap<string, Exercise>
}

/**
 * Edits a local draft; every valid change is saved right away (no "Save" button to forget at the gym).
 * Invalid drafts (e.g. no name) are not saved until fixed.
 */
export function TemplateEditor({ initial, exercises }: Props) {
  const [draft, setDraft] = useState(initial)
  const [adding, setAdding] = useState(false)
  const initialRef = useRef(initial)
  const errors = useMemo(() => validateTemplate(draft), [draft])
  const valid = !hasErrors(errors)

  useEffect(() => {
    if (valid && draft !== initialRef.current) void saveTemplate(draft)
  }, [draft, valid])

  const updateItems = (update: (items: readonly TemplateItem[]) => TemplateItem[]) =>
    setDraft((d) => ({ ...d, items: update(d.items) }))

  const inFicha = useMemo(() => new Set(draft.items.map((i) => i.exerciseId)), [draft.items])

  return (
    <>
      <div className="mb-4">
        <TextField
          label="Nome da ficha"
          value={draft.name}
          onChange={(name) => setDraft((d) => ({ ...d, name }))}
          error={errors.name}
          required
        />
      </div>

      <p role="status" className={`mb-4 text-sm ${valid ? 'text-zinc-400' : 'text-danger'}`}>
        {valid ? 'Alterações salvas automaticamente.' : 'Não salvo: corrija os campos em vermelho.'}
        {draft.items.length > 0 && (
          <span className="block text-zinc-300">
            {draft.items.length} {draft.items.length === 1 ? 'exercício' : 'exercícios'} · cerca de{' '}
            {formatMinutes(estimateTemplateSeconds(draft.items))}
          </span>
        )}
      </p>

      <ItemList items={draft.items} exercises={exercises} errors={errors.items} onItemsChange={updateItems} />

      <Button variant="primary" className="mt-4 w-full" onClick={() => setAdding(true)}>
        + Adicionar exercícios
      </Button>

      {adding && (
        <AddExerciseSheet
          exercises={[...exercises.values()]}
          inFicha={inFicha}
          onClose={() => setAdding(false)}
          onToggle={(exercise) => updateItems((items) => toggleExercise(items, exercise))}
        />
      )}
    </>
  )
}
