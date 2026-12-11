import { EQUIPMENT_LABELS } from '../../lib/labels'
import { EQUIPMENT, type LoadIncrements as Increments } from '../../types/domain'

/** Common smallest steps in gyms (kg). */
const OPTIONS = [0.5, 1, 1.25, 2, 2.5, 5, 10]

const kg = (n: number) => `${n.toLocaleString('pt-BR')} kg`

export function LoadIncrements({ value, onChange }: { value: Increments; onChange: (next: Increments) => void }) {
  return (
    <ul className="space-y-2">
      {EQUIPMENT.map((eq) => {
        const id = `inc-${eq}`
        const current = value[eq]
        const options = OPTIONS.includes(current) ? OPTIONS : [...OPTIONS, current].sort((a, b) => a - b)
        return (
          <li key={eq} className="flex items-center justify-between gap-3">
            <label htmlFor={id} className="text-base">
              {EQUIPMENT_LABELS[eq]}
              {eq === 'dumbbell' && <span className="block text-sm text-zinc-400">por halter</span>}
            </label>
            <select
              id={id}
              value={current}
              onChange={(e) => onChange({ ...value, [eq]: Number(e.target.value) })}
              className="min-h-12 w-28 rounded-xl bg-zinc-800 px-3 text-base"
            >
              {options.map((o) => (
                <option key={o} value={o}>
                  {kg(o)}
                </option>
              ))}
            </select>
          </li>
        )
      })}
    </ul>
  )
}
