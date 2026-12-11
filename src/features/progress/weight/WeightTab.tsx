import type { BodyWeight } from '../../../types/domain'
import {
  formatBodyKg,
  formatSignedKg,
  goalKgAt,
  weeklyPaceKg,
  withMovingAverage,
  type WeightGoal,
  type WeightPoint,
} from '../../../lib/bodyWeight'
import { parseIsoDate } from '../../../lib/dates'
import { MONTH_SHORT, formatShortDate } from '../../../lib/format'
import { deleteBodyWeight } from '../../../db/repos/bodyWeights'
import { StatTile } from '../StatTile'
import { WeightChart } from './WeightChart'
import { WeightForm } from './WeightForm'

const round1 = (n: number) => Math.round(n * 10) / 10

export function WeightTab({ entries, goal, todayIso }: { entries: BodyWeight[]; goal: WeightGoal; todayIso: string }) {
  const points = withMovingAverage(entries)
  const last = points.at(-1)
  const pace = weeklyPaceKg(entries)
  const goalToday = goalKgAt(goal, todayIso)
  const target = parseIsoDate(goal.targetDate)

  return (
    <>
      <WeightForm key={todayIso} entries={entries} todayIso={todayIso} defaultKg={last?.kg ?? goal.startKg} />

      {last && (
        <dl className="mb-4 grid grid-cols-3 gap-2">
          <StatTile label="Média 4 sem." value={formatBodyKg(last.avgKg)} hint={`última ${formatBodyKg(last.kg)}`} />
          <StatTile
            label="Meta hoje"
            value={formatBodyKg(goalToday)}
            hint={`${formatSignedKg(round1(last.avgKg - goalToday))} vs meta`}
          />
          <StatTile
            label="Ritmo"
            value={pace === null ? '—' : formatSignedKg(round1(pace))}
            hint={pace === null ? 'precisa de 2 semanas' : 'por semana · ideal 0,2–0,3'}
          />
        </dl>
      )}

      {points.length > 0 && <WeightChart points={points} goal={goal} />}
      <p className="mb-4 mt-2 text-sm text-zinc-400">
        Meta: de {formatBodyKg(goal.startKg)} para {formatBodyKg(goal.targetKg)} até {MONTH_SHORT[target.getMonth()]}/
        {target.getFullYear()} (+1 kg por mês). A média de 4 semanas é a que vale: o peso de um dia varia com água e
        comida.
      </p>

      {points.length > 0 && <WeightTable points={points} />}
    </>
  )
}

function WeightTable({ points }: { points: WeightPoint[] }) {
  const remove = (p: WeightPoint) => {
    if (window.confirm(`Apagar a pesagem de ${formatShortDate(parseIsoDate(p.date))} (${formatBodyKg(p.kg)})?`)) {
      void deleteBodyWeight(p.date)
    }
  }
  return (
    <>
      <h2 className="mb-2 text-lg font-semibold">Pesagens</h2>
      <table className="w-full text-left text-sm">
        <thead className="text-zinc-400">
          <tr>
            <th className="py-2 font-normal">Data</th>
            <th className="py-2 text-right font-normal">Peso</th>
            <th className="py-2 text-right font-normal">Média 4 sem.</th>
            <th className="w-12 py-2">
              <span className="sr-only">Apagar</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {[...points].reverse().map((p) => (
            <tr key={p.date} className="border-t border-zinc-800">
              <td className="py-1">{formatShortDate(parseIsoDate(p.date))}</td>
              <td className="py-1 text-right tabular-nums">{formatBodyKg(p.kg)}</td>
              <td className="py-1 text-right tabular-nums text-zinc-300">{formatBodyKg(p.avgKg)}</td>
              <td className="py-1 text-right">
                <button
                  type="button"
                  onClick={() => remove(p)}
                  aria-label={`Apagar pesagem de ${formatShortDate(parseIsoDate(p.date))}`}
                  className="h-12 w-12 rounded-xl text-zinc-400 active:bg-zinc-800"
                >
                  ✕
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
