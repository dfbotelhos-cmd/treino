import { VOLUME_RANGE } from '../../../lib/volume'

const pct = (value: number, max: number) => `${Math.min(100, (value / max) * 100)}%`

/** Shared scale above the meters: the 10–20 reference band and the series keys. */
export function VolumeScale({ scaleMax, showPlanned }: { scaleMax: number; showPlanned: boolean }) {
  return (
    <div className="mb-3">
      <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-300">
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-r-[4px] bg-accent" aria-hidden="true" /> feitas
        </li>
        {showPlanned && (
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-r-[4px] bg-accent/35" aria-hidden="true" /> plano da semana
          </li>
        )}
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 bg-zinc-700" aria-hidden="true" /> faixa {VOLUME_RANGE.min}–{VOLUME_RANGE.max}
        </li>
      </ul>
      <div className="relative h-4 text-xs tabular-nums text-zinc-400" aria-hidden="true">
        <span className="absolute -translate-x-1/2" style={{ left: pct(VOLUME_RANGE.min, scaleMax) }}>
          {VOLUME_RANGE.min}
        </span>
        <span className="absolute -translate-x-1/2" style={{ left: pct(VOLUME_RANGE.max, scaleMax) }}>
          {VOLUME_RANGE.max}
        </span>
      </div>
    </div>
  )
}

interface MeterProps {
  label: string
  done: number
  /** null = not shown (past weeks). */
  planned: number | null
  scaleMax: number
  figure: string
  status: string
}

/** One muscle: name, figure and status in text; the bar repeats them visually (hidden from screen readers). */
export function MuscleMeter({ label, done, planned, scaleMax, figure, status }: MeterProps) {
  const gap = planned !== null && planned > done && done > 0
  return (
    <li>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium text-zinc-100">{label}</span>
        <span className="text-right">
          <strong className="tabular-nums">{figure}</strong> <span className="text-zinc-400">{status}</span>
        </span>
      </div>
      <div className="relative h-3 overflow-hidden rounded-r-[4px] bg-zinc-800" aria-hidden="true">
        <div
          className="absolute inset-y-0 bg-zinc-700"
          style={{
            left: pct(VOLUME_RANGE.min, scaleMax),
            width: pct(VOLUME_RANGE.max - VOLUME_RANGE.min, scaleMax),
          }}
        />
        {planned !== null && planned > 0 && (
          <div className="absolute inset-y-0 left-0 rounded-r-[4px] bg-accent/35" style={{ width: pct(planned, scaleMax) }} />
        )}
        {done > 0 && (
          <div
            className={`absolute inset-y-0 left-0 rounded-r-[4px] bg-accent ${gap ? 'shadow-[2px_0_0_0_var(--color-zinc-900)]' : ''}`}
            style={{ width: pct(done, scaleMax) }}
          />
        )}
      </div>
    </li>
  )
}
