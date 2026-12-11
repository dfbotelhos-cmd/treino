import { useId } from 'react'
import { setWeekDay } from '../../db/repos/templates'
import { WEEKDAY_LABELS } from '../../lib/labels'
import type { WeekDayPlan, WorkoutTemplate } from '../../types/domain'

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]
const REST = '__rest__'

interface Props {
  week: WeekDayPlan[]
  templates: WorkoutTemplate[]
}

export function WeekEditor({ week, templates }: Props) {
  const titleId = useId()
  return (
    <section aria-labelledby={titleId} className="mb-6">
      <h2 id={titleId} className="mb-2 text-lg font-semibold">
        Semana
      </h2>
      <ul className="divide-y divide-zinc-800 rounded-2xl bg-zinc-900">
        {WEEK_ORDER.map((day) => {
          const current = week.find((w) => w.day === day)?.templateId ?? null
          const label = WEEKDAY_LABELS[day] ?? ''
          return (
            <li key={day} className="flex items-center gap-3 px-4 py-1">
              <label htmlFor={`${titleId}-${day}`} className="w-20 shrink-0 font-medium">
                {label}
              </label>
              <select
                id={`${titleId}-${day}`}
                value={current ?? REST}
                onChange={(e) => void setWeekDay(day, e.target.value === REST ? null : e.target.value)}
                className={`min-h-12 flex-1 rounded-xl bg-zinc-800 px-3 text-base ${current ? '' : 'text-zinc-400'}`}
              >
                <option value={REST}>Descanso</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
