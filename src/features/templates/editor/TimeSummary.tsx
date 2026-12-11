import { estimateTemplateSeconds, formatMinutes } from '../../../lib/time'
import type { WorkoutTemplate } from '../../../types/domain'

interface Props {
  template: WorkoutTemplate
  onLimitChange: (limitMin: number | undefined) => void
}

/** Sticky total time, updated on every edit, with the limit and a clear over-limit warning. */
export function TimeSummary({ template, onLimitChange }: Props) {
  const seconds = estimateTemplateSeconds(template.items)
  const limit = template.timeLimitMin
  const limitSec = limit !== undefined ? limit * 60 : undefined
  const over = limitSec !== undefined && seconds > limitSec
  const ratio = limitSec ? Math.min(1, seconds / limitSec) : 0

  return (
    <div
      className={`sticky top-0 z-20 -mx-4 mb-4 border-b px-4 py-3 backdrop-blur ${
        over ? 'border-danger bg-red-950/90' : 'border-zinc-800 bg-zinc-950/90'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <p aria-live="polite" className="text-2xl font-bold tabular-nums">
          ⏱ {formatMinutes(seconds)}
          {limit !== undefined && <span className="text-base font-normal text-zinc-400"> / {limit} min</span>}
        </p>
        <label className="flex items-center gap-2 text-sm text-zinc-300">
          Limite
          <input
            type="number"
            inputMode="numeric"
            aria-label="Limite em minutos"
            placeholder="—"
            value={limit ?? ''}
            onChange={(e) => {
              const n = Number(e.target.value)
              onLimitChange(e.target.value === '' || !Number.isFinite(n) || n <= 0 ? undefined : Math.round(n))
            }}
            className="h-12 w-20 rounded-xl bg-zinc-800 text-center text-base"
          />
        </label>
      </div>
      {limitSec !== undefined && (
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-800" aria-hidden="true">
          <div className={`h-full ${over ? 'bg-danger' : 'bg-accent'}`} style={{ width: `${ratio * 100}%` }} />
        </div>
      )}
      {over && limitSec !== undefined && (
        <p role="alert" className="mt-2 font-semibold text-danger">
          ⚠ {formatMinutes(seconds - limitSec)} acima do limite
        </p>
      )}
    </div>
  )
}
