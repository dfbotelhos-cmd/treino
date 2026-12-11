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

export function ItemFields({ item, restHidden, restLabel, onChange }: Props) {
  return (
    <div className="mt-3 space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <NumberStepper label="Séries" value={item.sets} min={1} max={10} onChange={(sets) => onChange({ sets })} />
        <NumberStepper
          label="Execução por série"
          value={item.execSecondsPerSet}
          min={5}
          max={300}
          step={5}
          format={(v) => `${v} s`}
          onChange={(execSecondsPerSet) => onChange({ execSecondsPerSet })}
        />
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
      {restHidden ? (
        <p className="text-sm text-zinc-400">No superset, o descanso fica depois do par (no 2º exercício).</p>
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
      <label className="flex min-h-12 items-center gap-3">
        <input
          type="checkbox"
          className="h-6 w-6 accent-emerald-400"
          checked={item.lastSetToFailure}
          onChange={(e) => onChange({ lastSetToFailure: e.target.checked })}
        />
        Última série pode ir até a falha
      </label>
      <TextField
        label="Por quê"
        required
        multiline
        value={item.why}
        onChange={(why) => onChange({ why })}
        error={item.why.trim() ? undefined : 'Obrigatório: diga por que esse exercício está aqui.'}
      />
      <TextField label="Observações" multiline value={item.notes} onChange={(notes) => onChange({ notes })} />
    </div>
  )
}
