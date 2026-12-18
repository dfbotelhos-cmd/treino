import { useState } from 'react'
import { prefill } from '../../lib/performance'
import { primeAudio } from '../../platform/alerts'
import type { SessionEntry, SetLog, TemplateItem } from '../../types/domain'
import { BigStepper } from './BigStepper'

interface Props {
  entry: SessionEntry
  setIndex: number
  item: TemplateItem
  last: SetLog[] | null
  /** Load to start from when there is no "last time" (null = none). */
  targetWeightKg: number | null
  weightStep: number
  onConfirm: (values: { weightKg: number; reps: number }) => void
}

/**
 * Load and reps already filled in (today's previous set, else last time): one tap on the big button logs the set.
 * Rendered with a key per set, so values reset when moving to another set.
 */
export function SetForm({ entry, setIndex, item, last, targetWeightKg, weightStep, onConfirm }: Props) {
  const initial = prefill(entry, setIndex, last ?? undefined, item, targetWeightKg)
  const [weightKg, setWeightKg] = useState(initial.weightKg)
  const [reps, setReps] = useState(initial.reps)
  const isEdit = Boolean(entry.sets[setIndex])

  return (
    <div>
      <div className="mb-3 flex gap-3">
        <BigStepper label="Carga" unit="kg" value={weightKg} step={weightStep} onChange={setWeightKg} />
        <BigStepper label="Reps" unit="repetições" value={reps} step={1} onChange={(r) => setReps(Math.round(r))} />
      </div>
      <button
        type="button"
        onClick={() => {
          primeAudio() // unlock sound inside the tap, for the rest-over beep
          onConfirm({ weightKg, reps })
        }}
        disabled={reps < 1}
        className="min-h-20 w-full rounded-2xl bg-accent text-2xl font-bold text-zinc-950 active:bg-accent-strong disabled:opacity-40"
      >
        {isEdit ? `Corrigir série ${setIndex + 1}` : `✓ Série ${setIndex + 1} feita`}
      </button>
    </div>
  )
}
