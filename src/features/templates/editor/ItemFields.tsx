import { NumberStepper } from '../../../components/ui/NumberStepper'
import { TextField } from '../../../components/ui/TextField'
import { formatRest } from '../../../lib/format'
import type { TemplateItem } from '../../../types/domain'

interface Props {
  item: TemplateItem
  /** First exercise of a superset: its rest is not used (the rest comes after the pair). */
  restHidden: boolean
  restLabel: string
  onChange: (patch: Partial<Omit<TemplateItem, 'id'>>) => void
}

/** Sets, reps and rest up front; the rest (RIR, execution time, notes) under "Mais opções". */
export function ItemFields({ item, restHidden, restLabel, onChange }: Props) {
  return (
    <div className="mt-3 space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <NumberStepper label="Séries" value={item.sets} min={1} max={10} onChange={(sets) => onChange({ sets })} />
        {restHidden ? (
          <p className="self-center text-sm text-zinc-400">No superset, o descanso fica depois do par.</p>
        ) : (
          <NumberStepper
            label={restLabel}
            value={item.restSec}
            min={0}
            max={600}
            step={15}
            format={formatRest}
            onChange={(restSec) => onChange({ restSec })}
          />
        )}
        <NumberStepper
          label="Reps mín."
          value={item.repMin}
          min={1}
          max={50}
          onChange={(repMin) => onChange({ repMin, repMax: Math.max(repMin, item.repMax) })}
        />
        <NumberStepper
          label="Reps máx."
          value={item.repMax}
          min={1}
          max={50}
          onChange={(repMax) => onChange({ repMax, repMin: Math.min(repMax, item.repMin) })}
        />
      </div>

      <details className="rounded-xl bg-zinc-950/60 px-3 open:pb-3">
        <summary className="flex min-h-12 cursor-pointer items-center text-zinc-300">Mais opções</summary>
        <div className="mt-2 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <NumberStepper
              label="RIR mín."
              value={item.rirMin}
              min={0}
              max={5}
              onChange={(rirMin) => onChange({ rirMin, rirMax: Math.max(rirMin, item.rirMax) })}
            />
            <NumberStepper
              label="RIR máx."
              value={item.rirMax}
              min={0}
              max={5}
              onChange={(rirMax) => onChange({ rirMax, rirMin: Math.min(rirMax, item.rirMin) })}
            />
          </div>
          <p className="text-sm text-zinc-400">RIR: quantas repetições ainda daria para fazer ao parar a série.</p>
          <NumberStepper
            label="Tempo de cada série"
            value={item.execSecondsPerSet}
            min={5}
            max={300}
            step={5}
            format={(v) => `${v} s`}
            onChange={(execSecondsPerSet) => onChange({ execSecondsPerSet })}
          />
          <label className="flex min-h-12 items-center gap-3">
            <input
              type="checkbox"
              className="h-6 w-6 accent-accent"
              checked={item.lastSetToFailure}
              onChange={(e) => onChange({ lastSetToFailure: e.target.checked })}
            />
            Última série pode ir até a falha
          </label>
          <TextField label="Observações" multiline value={item.notes} onChange={(notes) => onChange({ notes })} />
        </div>
      </details>
    </div>
  )
}
