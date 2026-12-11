import { PageHeader } from '../../components/ui/PageHeader'
import { ComingSoon } from '../../components/ui/ComingSoon'
import { useTemplates, useWeekPlan } from '../../db/hooks'
import { WEEKDAY_SHORT } from '../../lib/labels'
import { TimeBadge } from './TimeBadge'

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

export function TemplatesPage() {
  const templates = useTemplates()
  const week = useWeekPlan()

  if (!templates || !week) return <PageHeader title="Fichas" subtitle="Carregando…" />

  const nameOf = (id: string | null) => templates.find((t) => t.id === id)?.name ?? 'Descanso'

  return (
    <>
      <PageHeader title="Fichas" subtitle={`${templates.length} fichas`} />

      <section aria-labelledby="week-title" className="mb-6">
        <h2 id="week-title" className="mb-2 text-lg font-semibold">
          Semana
        </h2>
        <ul className="grid grid-cols-7 gap-1 text-center text-xs">
          {WEEK_ORDER.map((day) => {
            const plan = week.find((w) => w.day === day)
            const rest = !plan?.templateId
            return (
              <li key={day} className={`rounded-lg p-2 ${rest ? 'bg-zinc-900 text-zinc-500' : 'bg-zinc-800'}`}>
                <span className="block font-semibold">{WEEKDAY_SHORT[day]}</span>
                <span className="block">{nameOf(plan?.templateId ?? null)}</span>
              </li>
            )
          })}
        </ul>
      </section>

      <ul className="space-y-3">
        {templates.map((t) => (
          <li key={t.id} className="flex items-center justify-between gap-3 rounded-2xl bg-zinc-900 p-4">
            <div>
              <h3 className="text-xl font-semibold">{t.name}</h3>
              <p className="text-sm text-zinc-400">{t.items.length} exercícios</p>
            </div>
            <TimeBadge template={t} />
          </li>
        ))}
      </ul>

      <div className="mt-6">
        <ComingSoon phase={1}>Criar, editar, duplicar e reordenar fichas; biblioteca de exercícios.</ComingSoon>
      </div>
    </>
  )
}
