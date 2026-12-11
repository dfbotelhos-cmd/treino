import { useId } from 'react'

interface Props {
  label: string
  value: number
  onChange: (value: number) => void
  step?: number
  min?: number
  max?: number
  /** Shown instead of the raw number (e.g. "1min30"). Typing is disabled when set. */
  format?: (value: number) => string
}

/** − value + with 48 px buttons, usable with one thumb. */
export function NumberStepper({ label, value, onChange, step = 1, min = 0, max = 999, format }: Props) {
  const id = useId()
  const clamp = (v: number) => Math.min(max, Math.max(min, v))
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm text-zinc-400">
        {label}
      </label>
      <div className="flex items-center overflow-hidden rounded-xl bg-zinc-800">
        <button
          type="button"
          aria-label={`Diminuir ${label}`}
          className="h-12 w-12 shrink-0 text-2xl active:bg-zinc-700 disabled:opacity-30"
          disabled={value <= min}
          onClick={() => onChange(clamp(value - step))}
        >
          −
        </button>
        {format ? (
          <output id={id} className="flex-1 text-center text-lg font-semibold tabular-nums">
            {format(value)}
          </output>
        ) : (
          <input
            id={id}
            type="number"
            inputMode="numeric"
            className="h-12 w-full min-w-0 flex-1 bg-transparent text-center text-lg font-semibold tabular-nums outline-none"
            value={value}
            min={min}
            max={max}
            onChange={(e) => {
              const n = Number(e.target.value)
              if (Number.isFinite(n)) onChange(clamp(Math.round(n)))
            }}
          />
        )}
        <button
          type="button"
          aria-label={`Aumentar ${label}`}
          className="h-12 w-12 shrink-0 text-2xl active:bg-zinc-700 disabled:opacity-30"
          disabled={value >= max}
          onClick={() => onChange(clamp(value + step))}
        >
          +
        </button>
      </div>
    </div>
  )
}
