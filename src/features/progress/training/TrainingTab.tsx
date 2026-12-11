import type { Exercise, Session, WeekDayPlan } from '../../../types/domain'
import { isoDateOf } from '../../../lib/dates'
import { streaks } from '../../../lib/streak'
import { EmptyState, StatTile } from '../StatTile'
import { MonthCalendar } from './MonthCalendar'
import { SessionHistory } from './SessionHistory'

interface Props {
  sessions: Session[]
  exercises: Map<string, Exercise>
  weekPlan: WeekDayPlan[]
  today: Date
}

/** Streak, calendar of trained days and the list of every finished workout. */
export function TrainingTab({ sessions, exercises, weekPlan, today }: Props) {
  const byDay = new Map<string, Session[]>()
  for (const s of [...sessions].reverse()) {
    const day = isoDateOf(s.startedAt)
    byDay.set(day, [...(byDay.get(day) ?? []), s])
  }
  const restWeekdays = new Set(weekPlan.filter((d) => !d.templateId).map((d) => d.day))
  const { current, best } = streaks({ trained: new Set(byDay.keys()), restWeekdays, today })
  const plural = (n: number) => (n === 1 ? 'treino' : 'treinos')

  return (
    <>
      <dl className="mb-2 grid grid-cols-3 gap-2">
        <StatTile label="Sequência" value={String(current)} hint={`${plural(current)} seguidos`} />
        <StatTile label="Melhor" value={String(best)} hint="sequência" />
        <StatTile label="Total" value={String(sessions.length)} hint={plural(sessions.length)} />
      </dl>
      <p className="mb-4 text-sm text-zinc-400">
        A sequência só quebra se você faltar num dia de treino da semana. Descanso e o dia de hoje não contam como falta.
      </p>

      <MonthCalendar byDay={byDay} today={today} firstIso={sessions.length ? isoDateOf(sessions.at(-1)?.startedAt ?? 0) : undefined} />

      <h2 className="mb-2 text-lg font-semibold">Histórico</h2>
      {sessions.length ? (
        <SessionHistory sessions={sessions} exercises={exercises} />
      ) : (
        <EmptyState>Nenhum treino finalizado ainda. Comece pela aba Hoje.</EmptyState>
      )}
    </>
  )
}
