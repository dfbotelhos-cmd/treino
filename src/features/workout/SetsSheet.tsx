import { useState } from 'react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'
import { NumberStepper } from '../../components/ui/NumberStepper'
import { Toggle } from '../../components/ui/Toggle'
import { MAX_SETS } from '../../lib/session'

interface Props {
  exerciseName: string
  current: number
  doneCount: number
  /** Sets in the template now; null = can't save there (deload week or template deleted). */
  templateSets: number | null
  isDeload: boolean
  onSave: (count: number, saveToTemplate: boolean) => void
  onClose: () => void
}

/** Add or remove sets for today, optionally keeping the change in the template. */
export function SetsSheet({ exerciseName, current, doneCount, templateSets, isDeload, onSave, onClose }: Props) {
  const [count, setCount] = useState(current)
  const [save, setSave] = useState(false)
  return (
    <Sheet title={`Séries — ${exerciseName}`} onClose={onClose}>
      <NumberStepper label="Séries hoje" value={count} onChange={setCount} min={Math.max(1, doneCount)} max={MAX_SETS} />
      {doneCount > 0 && <p className="mt-1 text-sm text-zinc-400">Não dá para tirar séries já feitas ({doneCount}).</p>}

      <div className="mt-4 rounded-xl bg-zinc-900 p-3">
        {templateSets === null ? (
          <p className="text-sm text-zinc-400">
            {isDeload
              ? 'Semana de deload: a mudança vale só para hoje (a ficha continua com as séries normais).'
              : 'A ficha deste treino não existe mais: a mudança vale só para hoje.'}
          </p>
        ) : (
          <Toggle
            label="Salvar na ficha"
            hint={`Vale também nos próximos treinos (hoje a ficha tem ${templateSets}).`}
            checked={save}
            onChange={setSave}
          />
        )}
      </div>

      <Button variant="primary" className="mt-4 w-full" onClick={() => onSave(count, save && templateSets !== null)}>
        {save && templateSets !== null ? 'Salvar hoje e na ficha' : 'Salvar só hoje'}
      </Button>
    </Sheet>
  )
}
