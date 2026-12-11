import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { finishedSessions, useExerciseMap, useSettings } from '../../db/hooks'
import { formatMinutes } from '../../lib/time'
import { formatWeekdayDate } from '../../lib/format'
import { formatKg, summarize } from '../../lib/performance'
import { PageHeader } from '../../components/ui/PageHeader'
import { NextTimeList } from './NextTimeList'
import { SessionExercises } from './SessionExercises'

/** End-of-workout summary; also the detail of a past workout when opened from Progresso (?de=historico). */
export function SummaryPage() {
  const { sessionId = '' } = useParams()
  const [params] = useSearchParams()
  const fromHistory = params.get('de') === 'historico'
  const navigate = useNavigate()
  const exercises = useExerciseMap()
  const settings = useSettings()
  const data = useLiveQuery(async () => {
    const session = await db.sessions.get(sessionId)
    if (!session) return null
    const history = (await finishedSessions()).filter((s) => s.startedAt < session.startedAt)
    return { session, history }
  }, [sessionId])

  if (data === undefined || !exercises) return <PageHeader title="Resumo" subtitle="Carregando…" />
  if (data === null) return <PageHeader title="Resumo" subtitle="Treino não encontrado." />

  const { session, history } = data
  const sum = summarize(session, history, exercises)
  const diff = sum.durationSec - sum.estimatedSec
  const nameOf = (id: string) => exercises.get(id)?.name ?? 'Exercício'
  const notes = session.entries.filter((e) => e.note)

  return (
    <>
      {fromHistory ? (
        <PageHeader
          title={session.templateSnapshot.name}
          subtitle={`${formatWeekdayDate(new Date(session.startedAt))}${session.isDeload ? ' · deload' : ''}`}
        />
      ) : (
        <PageHeader title="Treino finalizado" subtitle={session.templateSnapshot.name} />
      )}

      <dl className="mb-4 grid grid-cols-2 gap-3">
        <Stat label="Duração real" value={formatMinutes(sum.durationSec)} />
        <Stat
          label="Estimada"
          value={formatMinutes(sum.estimatedSec)}
          hint={diff === 0 ? 'no tempo' : `${diff > 0 ? '+' : '−'}${formatMinutes(Math.abs(diff))}`}
        />
        <Stat label="Volume total" value={formatKg(sum.volumeKg)} hint="séries × reps × carga" />
        <Stat label="Séries" value={`${sum.setsDone}/${sum.setsPlanned}`} />
      </dl>

      <section className="mb-4">
        <h2 className="mb-2 text-lg font-semibold">Recordes</h2>
        {sum.records.length ? (
          <ul className="space-y-2">
            {sum.records.map((r) => (
              <li key={`${r.exerciseId}-${r.kind}`} className="rounded-xl bg-zinc-900 p-3">
                🏆 <strong>{nameOf(r.exerciseId)}</strong>: {r.kind === 'weight' ? 'carga máxima' : '1RM estimado'}{' '}
                {formatKg(r.value)} <span className="text-zinc-400">(antes {formatKg(r.previous)})</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-zinc-400">Nenhum recorde hoje. Consistência é o que faz crescer.</p>
        )}
      </section>

      {settings && !fromHistory && (
        <section className="mb-4">
          <h2 className="mb-2 text-lg font-semibold">Para o próximo treino</h2>
          <NextTimeList session={session} history={history} exercises={exercises} settings={settings} />
        </section>
      )}

      <section className="mb-4">
        <h2 className="mb-2 text-lg font-semibold">Exercícios</h2>
        <SessionExercises session={session} exercises={exercises} />
      </section>

      {notes.length > 0 && (
        <section className="mb-4">
          <h2 className="mb-2 text-lg font-semibold">Notas</h2>
          <ul className="space-y-2">
            {notes.map((e) => (
              <li key={e.templateItemId} className="rounded-xl bg-zinc-900 p-3">
                <strong>{nameOf(e.exerciseId)}:</strong> {e.note}
              </li>
            ))}
          </ul>
        </section>
      )}

      {fromHistory ? (
        <button
          type="button"
          onClick={() => void (window.history.length > 1 ? navigate(-1) : navigate('/progresso'))}
          className="flex min-h-14 w-full items-center justify-center rounded-2xl bg-zinc-800 text-lg font-semibold active:bg-zinc-700"
        >
          ← Voltar
        </button>
      ) : (
        <Link
          to="/"
          className="flex min-h-14 items-center justify-center rounded-2xl bg-accent text-lg font-bold text-zinc-950"
        >
          Concluir
        </Link>
      )}
    </>
  )
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl bg-zinc-900 p-3">
      <dt className="text-sm text-zinc-400">{label}</dt>
      <dd className="text-2xl font-bold tabular-nums">{value}</dd>
      {hint && <dd className="text-sm text-zinc-400">{hint}</dd>}
    </div>
  )
}
