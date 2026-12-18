import { Link, useNavigate } from 'react-router'
import { PageHeader } from '../../components/ui/PageHeader'
import { Button } from '../../components/ui/Button'
import { useTemplates, useWeekPlan } from '../../db/hooks'
import { createTemplate } from '../../db/repos/templates'
import { BuildWorkoutCard } from './BuildWorkoutCard'
import { TemplateCard } from './TemplateCard'
import { WeekEditor } from './WeekEditor'

export function TemplatesPage() {
  const templates = useTemplates()
  const week = useWeekPlan()
  const navigate = useNavigate()

  if (!templates || !week) return <PageHeader title="Fichas" subtitle="Carregando…" />

  const onCreate = async () => {
    const id = await createTemplate()
    void navigate(`/fichas/${id}`)
  }

  return (
    <>
      <PageHeader title="Fichas" subtitle={`${templates.length} ${templates.length === 1 ? 'ficha' : 'fichas'}`} />
      {templates.length === 0 ? <BuildWorkoutCard /> : <WeekEditor week={week} templates={templates} />}

      <div className="mb-3 flex gap-2">
        <Button variant="primary" className="flex-1" onClick={() => void onCreate()}>
          + Nova ficha
        </Button>
        <Link
          to="/fichas/biblioteca"
          className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl bg-zinc-800 px-4"
        >
          Biblioteca
        </Link>
      </div>

      <ul className="space-y-3">
        {templates.map((t, index) => (
          <TemplateCard key={t.id} template={t} isFirst={index === 0} isLast={index === templates.length - 1} />
        ))}
      </ul>

      {templates.length > 0 && (
        <Link
          to="/fichas/montar"
          className="mt-6 mb-2 flex min-h-12 items-center justify-center rounded-xl border border-zinc-800 font-medium text-zinc-300 active:bg-zinc-900"
        >
          Montar o treino do zero
        </Link>
      )}
    </>
  )
}
