import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { PageHeader } from '../../components/ui/PageHeader'
import {
  useBodyWeights,
  useExerciseMap,
  useFinishedSessions,
  useSettings,
  useTemplates,
  useWeekPlan,
} from '../../db/hooks'
import { toIsoDate } from '../../lib/dates'
import { ExercisesTab } from './exercises/ExercisesTab'
import { MusclesTab } from './muscles/MusclesTab'
import { TrainingTab } from './training/TrainingTab'
import { WeightTab } from './weight/WeightTab'

const TABS = [
  { id: 'treinos', label: 'Treinos' },
  { id: 'exercicios', label: 'Exercícios' },
  { id: 'musculos', label: 'Músculos' },
  { id: 'peso', label: 'Peso' },
] as const

/** Progress: workouts (streak, calendar, history), exercises (charts), muscles (weekly sets), body weight. */
export default function ProgressPage() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.find((t) => t.id === params.get('aba'))?.id ?? 'treinos'
  const [today] = useState(() => new Date())
  const sessions = useFinishedSessions()
  const exercises = useExerciseMap()
  const templates = useTemplates()
  const weekPlan = useWeekPlan()
  const bodyWeights = useBodyWeights()
  const settings = useSettings()

  const panel = () => {
    if (!sessions || !exercises || !templates || !weekPlan || !bodyWeights || !settings) {
      return <p className="text-zinc-400">Carregando…</p>
    }
    switch (tab) {
      case 'treinos':
        return <TrainingTab sessions={sessions} exercises={exercises} weekPlan={weekPlan} today={today} />
      case 'exercicios':
        return <ExercisesTab sessions={sessions} exercises={exercises} />
      case 'musculos':
        return (
          <MusclesTab sessions={sessions} exercises={exercises} templates={templates} weekPlan={weekPlan} today={today} />
        )
      case 'peso':
        return <WeightTab entries={bodyWeights} goal={settings.bodyWeightGoal} todayIso={toIsoDate(today)} />
    }
  }

  return (
    <>
      <PageHeader title="Progresso" />
      <div role="tablist" aria-label="Seções do progresso" className="mb-4 grid grid-cols-4 gap-1 rounded-2xl bg-zinc-900 p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="progress-panel"
            onClick={() => setParams({ aba: t.id }, { replace: true })}
            className={`min-h-12 rounded-xl text-sm ${
              tab === t.id ? 'bg-zinc-700 font-semibold text-zinc-50' : 'text-zinc-400 active:bg-zinc-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="progress-panel" aria-labelledby={`tab-${tab}`}>
        {panel()}
      </div>
    </>
  )
}
