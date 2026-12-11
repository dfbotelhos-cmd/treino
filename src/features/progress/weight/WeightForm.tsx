import { useId, useState } from 'react'
import type { BodyWeight } from '../../../types/domain'
import { formatBodyKg } from '../../../lib/bodyWeight'
import { daysBetween } from '../../../lib/dates'
import { BODY_KG_RANGE, saveBodyWeight } from '../../../db/repos/bodyWeights'
import { Button } from '../../../components/ui/Button'
import { BigStepper } from '../../workout/BigStepper'

/** Weekly weigh-in: date (today by default) and kg pre-filled with the last weigh-in. */
export function WeightForm({ entries, todayIso, defaultKg }: { entries: BodyWeight[]; todayIso: string; defaultKg: number }) {
  const dateId = useId()
  const [date, setDate] = useState(todayIso)
  const [kg, setKg] = useState(() => entries.find((e) => e.date === todayIso)?.kg ?? defaultKg)
  const [saved, setSaved] = useState<string | null>(null)
  const existing = entries.find((e) => e.date === date)
  const last = entries.at(-1)
  const daysSince = last ? daysBetween(last.date, todayIso) : null
  const valid = date !== '' && date <= todayIso && kg >= BODY_KG_RANGE.min && kg <= BODY_KG_RANGE.max

  const pickDate = (value: string) => {
    setDate(value)
    setSaved(null)
    const found = entries.find((e) => e.date === value)
    if (found) setKg(found.kg)
  }

  const save = async () => {
    await saveBodyWeight(date, kg)
    setSaved(`Pesagem salva: ${formatBodyKg(kg)}.`)
  }

  return (
    <section aria-label="Registrar peso" className="mb-4 rounded-2xl bg-zinc-900 p-4">
      <p className="mb-3 text-sm text-zinc-400">
        {last && daysSince !== null
          ? daysSince >= 7
            ? `Última pesagem há ${daysSince} dias: hora de se pesar.`
            : `Última pesagem: ${formatBodyKg(last.kg)}, ${daysSince === 0 ? 'hoje' : `há ${daysSince} ${daysSince === 1 ? 'dia' : 'dias'}`}.`
          : 'Primeira pesagem.'}{' '}
        Pese-se 1 vez por semana, no mesmo dia, de manhã, em jejum e depois do banheiro.
      </p>
      <div className="mb-3">
        <BigStepper
          label="Peso"
          unit="kg"
          value={kg}
          step={0.1}
          min={BODY_KG_RANGE.min}
          onChange={(v) => {
            setKg(v)
            setSaved(null)
          }}
        />
      </div>
      <div className="mb-3 flex items-center gap-3">
        <label htmlFor={dateId} className="shrink-0 text-sm text-zinc-400">
          Data
        </label>
        <input
          id={dateId}
          type="date"
          value={date}
          max={todayIso}
          onChange={(e) => pickDate(e.target.value)}
          className="min-h-12 flex-1 rounded-xl bg-zinc-800 px-3 text-base"
        />
      </div>
      <Button variant="primary" className="w-full" disabled={!valid} onClick={() => void save()}>
        {existing ? 'Atualizar pesagem' : 'Salvar pesagem'}
      </Button>
      {saved && (
        <p role="status" className="mt-2 text-sm text-zinc-300">
          {saved}
        </p>
      )}
    </section>
  )
}
