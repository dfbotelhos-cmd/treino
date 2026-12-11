import { useState } from 'react'
import { Link } from 'react-router'
import type { Session } from '../../../types/domain'
import { MONTH_LABELS, monthGrid, shiftMonth } from '../../../lib/calendar'
import { parseIsoDate, toIsoDate } from '../../../lib/dates'
import { formatShortDate } from '../../../lib/format'
import { trainedInMonth } from '../../../lib/streak'

const HEADER = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const

interface Props {
  /** Finished sessions by local date (YYYY-MM-DD). */
  byDay: Map<string, Session[]>
  today: Date
  /** Earliest month that can be shown (first workout). */
  firstIso: string | undefined
}

/** Month view, Monday first: trained days are filled and open that workout's summary. */
export function MonthCalendar({ byDay, today, firstIso }: Props) {
  const [view, setView] = useState({ year: today.getFullYear(), month: today.getMonth() })
  const todayIso = toIsoDate(today)
  const monthKey = (y: number, m: number) => y * 12 + m
  const isCurrentMonth = monthKey(view.year, view.month) >= monthKey(today.getFullYear(), today.getMonth())
  const first = firstIso ? parseIsoDate(firstIso) : today
  const isFirstMonth = monthKey(view.year, view.month) <= monthKey(first.getFullYear(), first.getMonth())
  const count = trainedInMonth(new Set(byDay.keys()), view.year, view.month)

  return (
    <section aria-label="Calendário de treinos" className="mb-4 rounded-2xl bg-zinc-900 p-3">
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          aria-label="Mês anterior"
          disabled={isFirstMonth}
          onClick={() => setView(shiftMonth(view.year, view.month, -1))}
          className="h-12 w-12 rounded-xl text-xl active:bg-zinc-800 disabled:opacity-30"
        >
          ←
        </button>
        <h3 className="font-semibold">
          {MONTH_LABELS[view.month]} {view.year}
        </h3>
        <button
          type="button"
          aria-label="Próximo mês"
          disabled={isCurrentMonth}
          onClick={() => setView(shiftMonth(view.year, view.month, 1))}
          className="h-12 w-12 rounded-xl text-xl active:bg-zinc-800 disabled:opacity-30"
        >
          →
        </button>
      </div>

      <table className="w-full table-fixed text-center">
        <thead>
          <tr className="text-xs text-zinc-400">
            {HEADER.map((d) => (
              <th key={d} className="pb-1 font-normal">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthGrid(view.year, view.month).map((week, i) => (
            <tr key={i}>
              {week.map((iso, j) => (
                <td key={iso ?? `pad-${j}`} className="p-0.5">
                  {iso && <DayCell iso={iso} sessions={byDay.get(iso)} isToday={iso === todayIso} future={iso > todayIso} />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-sm text-zinc-400">
        {count} {count === 1 ? 'treino' : 'treinos'} em {MONTH_LABELS[view.month]?.toLowerCase()}.
      </p>
    </section>
  )
}

function DayCell({ iso, sessions, isToday, future }: { iso: string; sessions?: Session[]; isToday: boolean; future: boolean }) {
  const day = parseIsoDate(iso).getDate()
  const ring = isToday ? 'ring-2 ring-zinc-50' : ''
  const first = sessions?.[0]
  if (sessions && first) {
    const names = sessions.map((s) => s.templateSnapshot.name).join(' e ')
    return (
      <Link
        to={`/treino/resumo/${first.id}?de=historico`}
        aria-label={`${formatShortDate(parseIsoDate(iso))}: ${names}`}
        className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent font-bold text-zinc-950 ${ring}`}
      >
        {day}
      </Link>
    )
  }
  return (
    <span
      className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full ${future ? 'text-zinc-500' : 'text-zinc-300'} ${ring}`}
    >
      {day}
    </span>
  )
}
