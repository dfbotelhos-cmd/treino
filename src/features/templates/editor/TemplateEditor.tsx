import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { TextField } from '../../../components/ui/TextField'
import { saveTemplate } from '../../../db/repos/templates'
import { estimateTemplateSeconds } from '../../../lib/time'
import { hasErrors, validateTemplate } from '../../../lib/validation'
import type { Exercise, TemplateItem, WorkoutTemplate } from '../../../types/domain'
import { AddExerciseSheet } from './AddExerciseSheet'
import { ItemList } from './ItemList'
import { SavingsPanel } from './SavingsPanel'
import { TimeSummary } from './TimeSummary'

interface Props {
  initial: WorkoutTemplate
  exercises: ReadonlyMap<string, Exercise>
}

/**
 * Edits a local draft; every valid change is saved right away (no "Save" button to forget at the gym).
 * Invalid drafts (e.g. missing "por quê") are not saved until fixed.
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

  const limitSec = draft.timeLimitMin !== undefined ? draft.timeLimitMin * 60 : undefined
  const over = limitSec !== undefined && estimateTemplateSeconds(draft.items) > limitSec

  return (
    <>
      <TimeSummary
        template={draft}
        onLimitChange={(timeLimitMin) =>
          setDraft((d) => {
            const next = { ...d, timeLimitMin }
            if (timeLimitMin === undefined) delete next.timeLimitMin
            return next
          })
        }
      />

      <div className="mb-4">
        <TextField
          label="Nome da ficha"
          value={draft.name}
          onChange={(name) => setDraft((d) => ({ ...d, name }))}
          error={errors.name}
          required
        />
      </div>

      <p role="status" className={`mb-4 text-sm ${valid ? 'text-zinc-500' : 'text-danger'}`}>
        {valid ? 'Alterações salvas automaticamente.' : 'Não salvo: corrija os campos em vermelho.'}
      </p>

      {over && <SavingsPanel items={draft.items} exercises={exercises} onApply={updateItems} />}

      <ItemList items={draft.items} exercises={exercises} errors={errors.items} onItemsChange={updateItems} />

      <Button variant="primary" className="mt-4 w-full" onClick={() => setAdding(true)}>
        + Adicionar exercício
      </Button>

      {adding && (
        <AddExerciseSheet
          exercises={[...exercises.values()]}
          onClose={() => setAdding(false)}
          onAdd={(item) => {
            updateItems((items) => [...items, item])
            setAdding(false)
          }}
        />
      )}
    </>
  )
}
