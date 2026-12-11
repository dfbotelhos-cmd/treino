import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis, type LabelProps } from 'recharts'
import type { ExercisePoint } from '../../../lib/exerciseStats'
import { formatDayMonth, formatWeekdayDate } from '../../../lib/format'
import { formatKg } from '../../../lib/performance'
import { AXIS_TICK, CHART_HEIGHT, chartColors, spreadTicks, useElementWidth } from '../charts/chartKit'
import { ChartLegend, TooltipBox, type KeyItem } from '../charts/ChartParts'

interface Datum {
  t: number
  weight: number
  e1rm: number
  reps: number
  deload: boolean
}

const MAX_DOTS = 8

interface Series extends KeyItem {
  key: 'weight' | 'e1rm' | 'reps'
  format: (v: number) => string
}

/** Max load and estimated 1RM per session (one kg axis for both); bodyweight-only → best reps. */
export function ExerciseChart({ points, repsOnly }: { points: ExercisePoint[]; repsOnly: boolean }) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const c = chartColors()
  const data: Datum[] = points.map((p) => ({
    t: p.at,
    weight: p.maxWeightKg,
    e1rm: p.bestE1rm,
    reps: p.maxReps,
    deload: p.isDeload,
  }))
  const reps = (v: number) => `${v} reps`
  const series: Series[] = repsOnly
    ? [{ key: 'reps', label: 'Mais reps numa série', color: c.accent, kind: 'line', format: reps }]
    : [
        { key: 'weight', label: 'Carga máxima', color: c.accent, kind: 'line', format: formatKg },
        { key: 'e1rm', label: '1RM estimado', color: c.context, kind: 'line', format: formatKg },
      ]
  const last = data.length - 1

  return (
    <figure className="rounded-2xl bg-zinc-900 p-3">
      {series.length > 1 && <ChartLegend items={series} />}
      <div ref={ref} role="img" aria-label={`Gráfico de ${series.map((s) => s.label).join(' e ')} por treino`}>
        <LineChart width={width} height={CHART_HEIGHT} data={data} margin={{ top: 8, right: 48, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={c.grid} />
          <XAxis
            dataKey="t"
            type="number"
            domain={['dataMin', 'dataMax']}
            ticks={spreadTicks(data.map((d) => d.t))}
            tickFormatter={(t: number) => formatDayMonth(new Date(t))}
            tick={{ ...AXIS_TICK, fill: c.axis }}
            axisLine={{ stroke: c.grid }}
            tickLine={false}
            padding={{ left: 12, right: 12 }}
          />
          <YAxis
            width={36}
            domain={['auto', 'auto']}
            allowDecimals={false}
            tickCount={4}
            tick={{ ...AXIS_TICK, fill: c.axis }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            isAnimationActive={false}
            cursor={{ stroke: c.reference, strokeWidth: 1 }}
            content={({ active, payload }) => {
              const d = payload?.[0]?.payload as Datum | undefined
              if (!d) return null
              return (
                <TooltipBox
                  active={active}
                  title={`${formatWeekdayDate(new Date(d.t))}${d.deload ? ' · deload' : ''}`}
                  rows={series.map((s) => ({ ...s, value: s.format(d[s.key]) }))}
                />
              )
            }}
          />
          {series.map((s) => (
            <Line
              key={s.key}
              dataKey={s.key}
              type="linear"
              stroke={s.color}
              strokeWidth={2}
              isAnimationActive={false}
              // Dots only while sparse: with many sessions their surface rings would make the line look dashed.
              dot={data.length <= MAX_DOTS ? { r: 4, fill: s.color, stroke: c.surface, strokeWidth: 2 } : false}
              activeDot={{ r: 6, fill: s.color, stroke: c.surface, strokeWidth: 2 }}
              label={(p: LabelProps) =>
                p.index === last ? (
                  <text x={Number(p.x) + 8} y={Number(p.y) + 4} fill={c.text} fontSize={12}>
                    {Number(p.value).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
                  </text>
                ) : (
                  <g />
                )
              }
            />
          ))}
        </LineChart>
      </div>
    </figure>
  )
}
