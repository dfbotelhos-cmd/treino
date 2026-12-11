import { useEffect, useRef } from 'react'
import { useNow } from '../../platform/useNow'
import { restFinishedAlert } from '../../platform/alerts'

interface Props {
  restEndsAt: number
  nextLabel: string
  sound: boolean
  vibration: boolean
  onAdjust: (deltaSec: number) => void
  onSkip: () => void
}

function mmss(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/**
 * Counts down to restEndsAt (a timestamp, so it stays right after locking the screen or reopening the app).
 * Beeps/vibrates once when it reaches zero while the app is open.
 */
export function RestTimer({ restEndsAt, nextLabel, sound, vibration, onAdjust, onSkip }: Props) {
  const now = useNow(true)
  const remaining = restEndsAt - now
  const over = remaining <= 0
  // Already over when the screen opened (e.g. app reopened later): don't beep for an old rest.
  // (useRef keeps only the first-render value, i.e. the time the timer appeared.)
  const alerted = useRef<number | null>(over ? restEndsAt : null)

  useEffect(() => {
    if (over && alerted.current !== restEndsAt) {
      alerted.current = restEndsAt
      restFinishedAlert({ sound, vibration })
    }
  }, [over, restEndsAt, sound, vibration])

  return (
    <section
      aria-label="Descanso"
      className={`mb-4 rounded-2xl p-4 ${over ? 'bg-accent text-zinc-950' : 'bg-zinc-900'}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold uppercase tracking-wide">{over ? 'Bora!' : 'Descanso'}</p>
        <p className={`truncate text-sm ${over ? '' : 'text-zinc-400'}`}>Próximo: {nextLabel}</p>
      </div>
      <p role="timer" aria-live="off" className="my-1 text-center text-6xl font-bold tabular-nums">
        {over ? 'Hora da série' : mmss(remaining)}
      </p>
      {!over && (
        <div className="grid grid-cols-3 gap-2">
          <button type="button" onClick={() => onAdjust(-15)} className="min-h-14 rounded-xl bg-zinc-800 text-lg font-semibold">
            −15 s
          </button>
          <button type="button" onClick={() => onAdjust(15)} className="min-h-14 rounded-xl bg-zinc-800 text-lg font-semibold">
            +15 s
          </button>
          <button type="button" onClick={onSkip} className="min-h-14 rounded-xl bg-zinc-700 text-lg font-semibold">
            Pular
          </button>
        </div>
      )}
    </section>
  )
}
