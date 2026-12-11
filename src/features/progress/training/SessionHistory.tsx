import { useState } from 'react'
import { Link } from 'react-router'
import type { Exercise, Session } from '../../../types/domain'
import { formatWeekdayDate } from '../../../lib/format'
import { doneSets, formatKg, sessionVolumeKg } from '../../../lib/performance'
import { formatMinutes } from '../../../lib/time'
import { Button } from '../../../components/ui/Button'

const PAGE = 10

/** Finished workouts, newest first; each opens its summary. */
export function SessionHistory({ sessions, exercises }: { sessions: Session[]; exercises: Map<string, Exercise> }) {
  const [shown, setShown] = useState(PAGE)
  return (
    <>
      <ul className="space-y-2">
        {sessions.slice(0, shown).map((s) => {
          const sets = s.entries.reduce((n, e) => n + doneSets(e).length, 0)
          const minutes = formatMinutes(Math.round(((s.finishedAt ?? s.startedAt) - s.startedAt) / 1000))
          return (
            <li key={s.id}>
              <Link
                to={`/treino/resumo/${s.id}?de=historico`}
                className="block rounded-2xl bg-zinc-900 px-4 py-3 active:bg-zinc-800"
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">
                    {s.templateSnapshot.name}
                    {s.isDeload && <span className="ml-2 rounded bg-zinc-800 px-1.5 text-xs text-zinc-300">deload</span>}
                  </span>
                  <span className="shrink-0 text-sm text-zinc-400">{formatWeekdayDate(new Date(s.startedAt))}</span>
                </span>
                <span className="text-sm text-zinc-400">
                  {minutes} · {sets} {sets === 1 ? 'série' : 'séries'} · {formatKg(sessionVolumeKg(s, exercises))}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      {sessions.length > shown && (
        <Button className="mt-3 w-full" onClick={() => setShown((n) => n + PAGE)}>
          Mostrar mais
        </Button>
      )}
    </>
  )
}
