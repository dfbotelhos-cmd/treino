import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { PageHeader } from '../../components/ui/PageHeader'
import { useExerciseMap, useFinishedToday, useTemplateForDay, useTemplates } from '../../db/hooks'
import { WEEKDAY_LABELS } from '../../lib/labels'
import { findActiveSession, useWorkoutStore } from '../../store/workoutStore'
import { BackupReminder } from '../settings/BackupReminder'
import { useAccount } from '../../cloud/accountFlow'
import { TemplateItemList } from '../templates/TemplateItemList'
import { TimeBadge } from '../templates/TimeBadge'
import { BuildWorkoutCard } from '../templates/BuildWorkoutCard'

export function TodayPage() {
  const day = new Date().getDay()
  const planned = useTemplateForDay(day)
  const templates = useTemplates()
  const exercises = useExerciseMap()
  const finishedToday = useFinishedToday()
  const active = useLiveQuery(async () => (await findActiveSession()) ?? null)
  const start = useWorkoutStore((s) => s.start)
  const navigate = useNavigate()
  const [pickedId, setPickedId] = useState<string | null>(null)
  // With an account the data is already in the cloud: no "only on this phone" backup nag.
  const inCloud = useAccount((s) => s.uid !== null)
  const weekday = WEEKDAY_LABELS[day] ?? ''

  // A workout in progress always comes first: reopening the app goes straight back to it.
  if (active) return <Navigate to="/treino" replace />
  if (planned === undefined || !exercises || !templates || active === undefined || !finishedToday) {
    return <PageHeader title="Hoje" subtitle="Carregando…" />
  }

  const template = templates.find((t) => t.id === pickedId) ?? planned
  const onStart = async () => {
    if (!template) return
    await start(template.id)
    void navigate('/treino')
  }

  return (
    <>
      <PageHeader
        title={templates.length === 0 ? 'Hoje' : (template?.name ?? 'Descanso')}
        subtitle={`${weekday}${template ? ` · ${template.items.length} exercícios` : ''}`}
      />

      {finishedToday.map((s) => (
        <Link
          key={s.id}
          to={`/treino/resumo/${s.id}`}
          className="mb-3 flex min-h-12 items-center rounded-xl bg-accent/15 px-4 font-semibold text-accent"
        >
          ✓ {s.templateSnapshot.name} feito hoje — ver resumo
        </Link>
      ))}
      {/* Right after training, not before: the reminder never stands between you and the workout. */}
      {finishedToday.length > 0 && !inCloud && <BackupReminder />}

      {templates.length === 0 ? (
        <BuildWorkoutCard />
      ) : template ? (
        <>
          <div className="mb-4 flex items-center justify-between gap-3">
            <TimeBadge template={template} />
            <Link
              to={`/fichas/${template.id}`}
              className="flex min-h-12 items-center rounded-xl bg-zinc-800 px-4 font-medium active:bg-zinc-700"
            >
              ✏️ Editar ficha
            </Link>
          </div>
          <button
            type="button"
            onClick={() => void onStart()}
            disabled={!template.items.length}
            className="mb-4 min-h-16 w-full rounded-2xl bg-accent text-xl font-bold text-zinc-950 active:bg-accent-strong disabled:opacity-40"
          >
            Iniciar treino
          </button>
          {!template.items.length && (
            <p className="-mt-2 mb-4 text-sm text-zinc-400">Esta ficha ainda não tem exercícios: toque em Editar ficha.</p>
          )}
        </>
      ) : (
        <p className="mb-4 text-lg text-zinc-300">Dia de descanso. Músculo cresce na recuperação. 😴</p>
      )}

      {templates.length > 0 && (
        <label className="mb-4 flex items-center gap-3">
          <span className="shrink-0 text-sm text-zinc-400">Treinar outra ficha</span>
          <select
            value={pickedId ?? ''}
            onChange={(e) => setPickedId(e.target.value || null)}
            className="min-h-12 flex-1 rounded-xl bg-zinc-800 px-3 text-base"
          >
            <option value="">{planned ? `${planned.name} (do dia)` : 'Descanso (do dia)'}</option>
            {templates
              .filter((t) => t.id !== planned?.id)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
          </select>
        </label>
      )}

      {template && <TemplateItemList items={template.items} exercises={exercises} />}

      <Link
        to="/fichas"
        className="mt-6 flex min-h-12 items-center justify-center rounded-xl border border-zinc-800 font-medium text-zinc-300 active:bg-zinc-900"
      >
        Criar ou editar fichas e a semana
      </Link>
    </>
  )
}
