import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
  type LabelProps,
} from 'recharts'
import { formatBodyKg, goalKgAt, type WeightGoal, type WeightPoint } from '../../../lib/bodyWeight'
import { parseIsoDate } from '../../../lib/dates'
import { MONTH_SHORT, formatWeekdayDate } from '../../../lib/format'
import { AXIS_TICK, CHART_HEIGHT, chartColors, useElementWidth } from '../charts/chartKit'
import { ChartLegend, TooltipBox, type KeyItem } from '../charts/ChartParts'

interface Datum extends WeightPoint {
  t: number
  goalKg: number
}

/** First day of each month between two timestamps (x-axis ticks). */
function monthTicks(from: number, to: number): number[] {
  const ticks: number[] = []
  const d = new Date(from)
  d.setDate(1)
  if (d.getTime() < from) d.setMonth(d.getMonth() + 1)
  for (; d.getTime() <= to; d.setMonth(d.getMonth() + 1)) ticks.push(d.getTime())
  return ticks
}

/**
 * Weigh-ins (context dots), their 4-week average (the story, in the accent) and the goal
 * as a dashed reference line from the start weight to the target. The x-axis spans the whole goal.
 */
export function WeightChart({ points, goal }: { points: WeightPoint[]; goal: WeightGoal }) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const c = chartColors()
  const data: Datum[] = points.map((p) => ({ ...p, t: parseIsoDate(p.date).getTime(), goalKg: goalKgAt(goal, p.date) }))
  const start = parseIsoDate(goal.startDate).getTime()
  const target = parseIsoDate(goal.targetDate).getTime()
  const xMin = Math.min(start, data[0]?.t ?? start)
  const xMax = Math.max(target, data.at(-1)?.t ?? target)
  const kgs = data.flatMap((d) => [d.kg, d.avgKg])
  // Round ticks: every 2 kg (5 kg if the range is wide), with a little room above and below.
  const low = Math.min(goal.startKg, ...kgs) - 0.5
  const high = Math.max(goal.targetKg, ...kgs) + 0.5
  const step = high - low > 14 ? 5 : 2
  const yMin = Math.floor(low / step) * step
  const yMax = Math.ceil(high / step) * step
  const yTicks = Array.from({ length: (yMax - yMin) / step + 1 }, (_, i) => yMin + i * step)

  const keys: (KeyItem & { field: 'kg' | 'avgKg' | 'goalKg' })[] = [
    { label: 'Pesagem', color: c.context, kind: 'dot', field: 'kg' },
    { label: 'Média 4 semanas', color: c.accent, kind: 'line', field: 'avgKg' },
    { label: 'Meta', color: c.reference, kind: 'dashed', field: 'goalKg' },
  ]

  return (
    <figure className="rounded-2xl bg-zinc-900 p-3">
      <ChartLegend items={keys} />
      <div ref={ref} role="img" aria-label="Gráfico do peso corporal, da média de 4 semanas e da meta">
        <LineChart width={width} height={CHART_HEIGHT} data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={c.grid} />
          <XAxis
            dataKey="t"
            type="number"
            domain={[xMin, xMax]}
            ticks={monthTicks(xMin, xMax)}
            tickFormatter={(t: number) => MONTH_SHORT[new Date(t).getMonth()] ?? ''}
            tick={{ ...AXIS_TICK, fill: c.axis }}
            axisLine={{ stroke: c.grid }}
            tickLine={false}
          />
          <YAxis
            width={32}
            domain={[yMin, yMax]}
            ticks={yTicks}
            tick={{ ...AXIS_TICK, fill: c.axis }}
            axisLine={false}
            tickLine={false}
          />
          <ReferenceLine
            segment={[
              { x: start, y: goal.startKg },
              { x: target, y: goal.targetKg },
            ]}
            stroke={c.reference}
            strokeWidth={1.5}
            strokeDasharray="6 4"
          />
          {/* The goal's name and number, just above the end of its line. */}
          <ReferenceDot
            x={target}
            y={goal.targetKg}
            r={0}
            label={(p: LabelProps) => {
              const vb = p.viewBox
              if (!vb || !('x' in vb)) return <g />
              return (
                <text x={(vb.x ?? 0) - 2} y={(vb.y ?? 0) - 8} textAnchor="end" fill={c.text} fontSize={12}>
                  meta {goal.targetKg} kg
                </text>
              )
            }}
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
                  title={formatWeekdayDate(parseIsoDate(d.date))}
                  rows={keys.map((k) => ({ ...k, value: formatBodyKg(d[k.field]) }))}
                />
              )
            }}
          />
          <Line
            dataKey="avgKg"
            type="linear"
            stroke={c.accent}
            strokeWidth={2}
            isAnimationActive={false}
            dot={false}
            activeDot={{ r: 5, fill: c.accent, stroke: c.surface, strokeWidth: 2 }}
          />
          <Line
            dataKey="kg"
            stroke="transparent"
            isAnimationActive={false}
            dot={{ r: 4, fill: c.context, stroke: c.surface, strokeWidth: 2 }}
            activeDot={{ r: 6, fill: c.context, stroke: c.surface, strokeWidth: 2 }}
          />
        </LineChart>
      </div>
    </figure>
  )
}
