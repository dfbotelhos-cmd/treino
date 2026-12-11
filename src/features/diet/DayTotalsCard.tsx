import { share, type DayTotals } from '../../lib/diet'

const n = (v: number) => v.toLocaleString('pt-BR')

function Meter({ label, value, target, unit }: { label: string; value: number; target: number; unit: string }) {
  return (
    <div>
      <p className="mb-1 flex items-baseline justify-between text-sm">
        <span className="text-zinc-300">{label}</span>
        <span>
          <strong className="text-base">{n(value)}</strong>
          <span className="text-zinc-400">
            {' '}
            de {n(target)} {unit}
          </span>
        </span>
      </p>
      <div className="h-3 overflow-hidden rounded-r-[4px] bg-zinc-800" aria-hidden="true">
        <div className="h-full rounded-r-[4px] bg-accent" style={{ width: `${share(value, target) * 100}%` }} />
      </div>
    </div>
  )
}

/** Today's calories and protein (meals marked as done) against the targets. */
export function DayTotalsCard({ totals, kcalTarget, proteinTarget }: { totals: DayTotals; kcalTarget: number; proteinTarget: number }) {
  const kcalLeft = Math.max(0, kcalTarget - totals.kcal)
  const proteinLeft = Math.max(0, proteinTarget - totals.proteinG)
  const summary =
    kcalLeft === 0 && proteinLeft === 0
      ? '✓ Metas do dia batidas.'
      : `Faltam ${kcalLeft ? `${n(kcalLeft)} kcal` : '0 kcal'} e ${proteinLeft ? `${proteinLeft} g de proteína` : '0 g de proteína'}.`
  return (
    <section aria-label="Totais de hoje" className="mb-4 space-y-3 rounded-2xl bg-zinc-900 p-4">
      <Meter label="Calorias" value={totals.kcal} target={kcalTarget} unit="kcal" />
      <Meter label="Proteína" value={totals.proteinG} target={proteinTarget} unit="g" />
      <p className="text-sm text-zinc-400" role="status">
        {summary}
      </p>
    </section>
  )
}
