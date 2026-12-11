import { useNow } from '../../platform/useNow'

interface Props {
  title: string
  startedAt: number
  done: number
  total: number
  onOverview: () => void
  onFinish: () => void
}

function elapsed(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}

export function WorkoutHeader({ title, startedAt, done, total, onOverview, onFinish }: Props) {
  const now = useNow(true, 1000)
  return (
    <header className="mb-4">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-zinc-400">{title}</p>
          <p className="whitespace-nowrap text-lg font-semibold tabular-nums">
            ⏱ {elapsed(now - startedAt)} · {done}/{total} <span className="text-sm font-normal text-zinc-400">séries</span>
          </p>
        </div>
        <button type="button" onClick={onOverview} className="min-h-12 rounded-xl bg-zinc-800 px-3">
          Exercícios
        </button>
        <button type="button" onClick={onFinish} className="min-h-12 rounded-xl bg-zinc-800 px-3 text-accent">
          Finalizar
        </button>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-800" aria-hidden="true">
        <div className="h-full bg-accent" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>
    </header>
  )
}
