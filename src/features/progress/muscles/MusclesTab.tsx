import { useState } from 'react'
import { MUSCLE_GROUPS, type Exercise, type Session, type WeekDayPlan, type WorkoutTemplate } from '../../../types/domain'
import { addDays, parseIsoDate, weekStartIso } from '../../../lib/dates'
import { formatShortDate } from '../../../lib/format'
import { MUSCLE_LABELS } from '../../../lib/labels'
import {
  VOLUME_RANGE,
  doneSetsByMuscle,
  formatSets,
  plannedSetsByMuscle,
  sessionsInWeek,
  volumeStatus,
  type VolumeStatus,
} from '../../../lib/volume'
import { MuscleMeter, VolumeScale } from './MuscleMeter'

interface Props {
  sessions: Session[]
  exercises: Map<string, Exercise>
  templates: WorkoutTemplate[]
  weekPlan: WeekDayPlan[]
  today: Date
}

const STATUS: Record<VolumeStatus, string> = { below: '↓ abaixo', in: '✓ na faixa', above: '↑ acima' }

function weekTitle(offset: number, monday: string): string {
  if (offset === 0) return 'Esta semana'
  if (offset === -1) return 'Semana passada'
  return `${formatShortDate(parseIsoDate(monday))} – ${formatShortDate(parseIsoDate(addDays(monday, 6)))}`
}

/** Weekly sets per muscle vs the 10–20 reference; the current week also shows what the plan asks for. */
export function MusclesTab({ sessions, exercises, templates, weekPlan, today }: Props) {
  const [offset, setOffset] = useState(0)
  const thisMonday = weekStartIso(today)
  const monday = addDays(thisMonday, offset * 7)
  const firstSession = sessions.at(-1)
  const canGoBack = firstSession !== undefined && weekStartIso(new Date(firstSession.startedAt)) < monday
  const isCurrent = offset === 0

  const done = doneSetsByMuscle(sessionsInWeek(sessions, monday), exercises)
  const planned = plannedSetsByMuscle(weekPlan, new Map(templates.map((t) => [t.id, t])), exercises)
  const muscles = MUSCLE_GROUPS.filter((m) => done[m] > 0 || (isCurrent && planned[m] > 0))
  const scaleMax = Math.max(VOLUME_RANGE.max + 4, ...muscles.map((m) => Math.max(done[m], isCurrent ? planned[m] : 0)))

  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label="Semana anterior"
          disabled={!canGoBack}
          onClick={() => setOffset((o) => o - 1)}
          className="h-12 w-12 rounded-xl bg-zinc-800 text-xl active:bg-zinc-700 disabled:opacity-30"
        >
          ←
        </button>
        <h2 className="text-lg font-semibold">{weekTitle(offset, monday)}</h2>
        <button
          type="button"
          aria-label="Próxima semana"
          disabled={isCurrent}
          onClick={() => setOffset((o) => o + 1)}
          className="h-12 w-12 rounded-xl bg-zinc-800 text-xl active:bg-zinc-700 disabled:opacity-30"
        >
          →
        </button>
      </div>

      <section className="rounded-2xl bg-zinc-900 p-4">
        {muscles.length === 0 ? (
          <p className="text-zinc-400">Nenhum treino finalizado nesta semana.</p>
        ) : (
          <>
            <VolumeScale scaleMax={scaleMax} showPlanned={isCurrent} />
            <ul className="space-y-3">
              {muscles.map((m) => {
                const reference = isCurrent ? planned[m] : done[m]
                return (
                  <MuscleMeter
                    key={m}
                    label={MUSCLE_LABELS[m]}
                    done={done[m]}
                    planned={isCurrent ? planned[m] : null}
                    scaleMax={scaleMax}
                    figure={isCurrent ? `${formatSets(done[m])} de ${formatSets(planned[m])}` : formatSets(done[m])}
                    status={STATUS[volumeStatus(reference)]}
                  />
                )
              })}
            </ul>
          </>
        )}
      </section>
      <p className="mt-2 text-sm text-zinc-400">
        Cada série conta 1 para o músculo principal do exercício e 0,5 para cada secundário. Referência para hipertrofia:{' '}
        {VOLUME_RANGE.min} a {VOLUME_RANGE.max} séries por semana.
        {isCurrent
          ? ' Nesta semana, a barra clara é o que o plano prevê, e ↓ ✓ ↑ comparam o plano com a faixa.'
          : ' ↓ ✓ ↑ comparam as séries feitas com a faixa.'}
      </p>
    </>
  )
}
