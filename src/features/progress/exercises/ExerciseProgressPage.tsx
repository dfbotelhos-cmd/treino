import { Link, useParams } from 'react-router'
import { useExerciseMap, useExerciseSessions } from '../../../db/hooks'
import { exerciseTimeline, isRepsOnly } from '../../../lib/exerciseStats'
import { formatWeekdayDate } from '../../../lib/format'
import { MUSCLE_LABELS } from '../../../lib/labels'
import { formatKg, formatPerformance } from '../../../lib/performance'
import { PageHeader } from '../../../components/ui/PageHeader'
import { BackLink, StatTile } from '../StatTile'
import { ExerciseChart } from './ExerciseChart'

/** History of one exercise: records, chart (max load and 1RM) and every session as a table. */
export default function ExerciseProgressPage() {
  const { exerciseId = '' } = useParams()
  const exercises = useExerciseMap()
  const sessions = useExerciseSessions(exerciseId)
  if (!exercises || !sessions) return <PageHeader title="Exercício" subtitle="Carregando…" />

  const exercise = exercises.get(exerciseId)
  const points = exerciseTimeline(sessions, exerciseId)
  const repsOnly = isRepsOnly(points)
  const best = (pick: (p: (typeof points)[number]) => number) => Math.max(0, ...points.map(pick))

  return (
    <>
      <BackLink to="/progresso?aba=exercicios">Progresso</BackLink>
      <PageHeader
        title={exercise?.name ?? 'Exercício'}
        subtitle={exercise ? MUSCLE_LABELS[exercise.primaryMuscle] : undefined}
      />

      {points.length === 0 ? (
        <p className="text-zinc-400">Nenhum treino finalizado com este exercício.</p>
      ) : (
        <>
          <dl className="mb-4 grid grid-cols-3 gap-2">
            {repsOnly ? (
              <StatTile label="Mais reps" value={String(best((p) => p.maxReps))} hint="numa série" />
            ) : (
              <>
                <StatTile label="Carga máx." value={formatKg(best((p) => p.maxWeightKg))} />
                <StatTile label="1RM est." value={formatKg(best((p) => p.bestE1rm))} hint="Epley" />
              </>
            )}
            <StatTile label="Treinos" value={String(points.length)} />
          </dl>

          {points.length >= 2 ? (
            <ExerciseChart points={points} repsOnly={repsOnly} />
          ) : (
            <p className="rounded-2xl bg-zinc-900 p-4 text-zinc-400">
              Faça mais um treino com este exercício para ver o gráfico.
            </p>
          )}
          {!repsOnly && (
            <p className="mt-2 text-sm text-zinc-400">
              1RM estimado = carga que você levantaria 1 vez, calculada pela fórmula de Epley com a sua melhor série.
            </p>
          )}

          <h2 className="mb-2 mt-5 text-lg font-semibold">Histórico</h2>
          <table className="w-full text-left text-sm">
            <thead className="text-zinc-400">
              <tr>
                <th className="py-2 font-normal">Data</th>
                <th className="py-2 font-normal">Séries</th>
                {!repsOnly && <th className="py-2 text-right font-normal">1RM est.</th>}
              </tr>
            </thead>
            <tbody>
              {[...points].reverse().map((p) => (
                <tr key={p.sessionId} className="border-t border-zinc-800 align-top">
                  <td className="py-2 pr-2 whitespace-nowrap">
                    <Link to={`/treino/resumo/${p.sessionId}?de=historico`} className="underline decoration-zinc-600">
                      {formatWeekdayDate(new Date(p.at))}
                    </Link>
                    {p.isDeload && <span className="block text-xs text-zinc-400">deload</span>}
                  </td>
                  <td className="py-2 pr-2">{formatPerformance(p.sets)}</td>
                  {!repsOnly && <td className="py-2 text-right tabular-nums">{formatKg(p.bestE1rm)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  )
}
