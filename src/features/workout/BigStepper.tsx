import { useId, useState } from 'react'

interface Props {
  label: string
  unit: string
  value: number
  step: number
  min?: number
  onChange: (value: number) => void
}

const format = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
const parse = (text: string) => Number(text.replace(',', '.'))

/** Large − value + for the gym: 64 px buttons, decimal keypad when typing (accepts "22,5"). */
export function BigStepper({ label, unit, value, step, min = 0, onChange }: Props) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const set = (n: number) => {
    setDraft(null)
    onChange(Math.max(min, Math.round(n * 100) / 100))
  }
  return (
    <div className="flex-1">
      <label htmlFor={id} className="mb-1 block text-center text-sm font-medium text-zinc-400">
        {label}
      </label>
      <div className="flex items-stretch overflow-hidden rounded-2xl bg-zinc-800">
        <button
          type="button"
          aria-label={`Menos ${label}`}
          className="w-12 shrink-0 text-3xl active:bg-zinc-700"
          onClick={() => set(value - step)}
        >
          −
        </button>
        <div className="flex min-w-0 flex-1 flex-col items-center justify-center py-2">
          <input
            id={id}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={draft ?? format(value)}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              setDraft(e.target.value)
              const n = parse(e.target.value)
              if (e.target.value.trim() !== '' && Number.isFinite(n) && n >= min) onChange(n)
            }}
            onBlur={() => setDraft(null)}
            className="w-full bg-transparent text-center text-3xl font-bold tabular-nums outline-none"
          />
          <span className="text-xs text-zinc-400">{unit}</span>
        </div>
        <button
          type="button"
          aria-label={`Mais ${label}`}
          className="w-12 shrink-0 text-3xl active:bg-zinc-700"
          onClick={() => set(value + step)}
        >
          +
        </button>
      </div>
    </div>
  )
}
