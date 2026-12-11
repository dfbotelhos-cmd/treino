import { PageHeader } from '../../components/ui/PageHeader'
import { ComingSoon } from '../../components/ui/ComingSoon'
import { useExerciseMap, useTemplateForDay } from '../../db/hooks'
import { WEEKDAY_LABELS } from '../../lib/labels'
import { TemplateItemList } from '../templates/TemplateItemList'
import { TimeBadge } from '../templates/TimeBadge'

export function TodayPage() {
  const day = new Date().getDay()
  const template = useTemplateForDay(day)
  const exercises = useExerciseMap()
  const weekday = WEEKDAY_LABELS[day] ?? ''

  if (template === undefined || !exercises) {
    return <PageHeader title="Hoje" subtitle="Carregando…" />
  }

  if (template === null) {
    return (
      <>
        <PageHeader title="Hoje" subtitle={`${weekday} — descanso`} />
        <p className="text-lg text-zinc-300">Dia de descanso. Músculo cresce na recuperação. 😴</p>
      </>
    )
  }

  return (
    <>
      <PageHeader title={template.name} subtitle={`${weekday} · ${template.items.length} exercícios`} />
      <div className="mb-4">
        <TimeBadge template={template} />
      </div>
      <div className="mb-4">
        <ComingSoon phase={2}>Modo academia: registrar séries, cronômetro de descanso e retomada.</ComingSoon>
      </div>
      <TemplateItemList items={template.items} exercises={exercises} />
    </>
  )
}
