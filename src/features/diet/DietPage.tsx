import { useState } from 'react'
import { PageHeader } from '../../components/ui/PageHeader'
import { meals, swaps } from '../../db/seed/diet'
import { useDoneMeals, useSettings } from '../../db/hooks'
import { toggleMeal } from '../../db/repos/dietLogs'
import { dayTotals } from '../../lib/diet'
import { toIsoDate } from '../../lib/dates'
import { formatWeekdayDate } from '../../lib/format'
import { AvoidText } from './AvoidText'
import { DayTotalsCard } from './DayTotalsCard'
import { MealCard } from './MealCard'
import { FoodChecker, VitaminCLists } from './VitaminC'

/** Today's menu from the diet doc: mark meals as done, totals vs targets, swaps and the vitamin C filter. */
export default function DietPage() {
  const [today] = useState(() => new Date())
  const date = toIsoDate(today)
  const done = useDoneMeals(date)
  const settings = useSettings()
  if (!done || !settings) return <PageHeader title="Dieta" subtitle="Carregando…" />

  const totals = dayTotals(meals, done)
  const menuKcal = dayTotals(meals, meals.map((m) => m.id))

  return (
    <>
      <PageHeader
        title="Dieta"
        subtitle={`Hoje, ${formatWeekdayDate(today)} · ${totals.done} de ${meals.length} refeições`}
      />
      <DayTotalsCard totals={totals} kcalTarget={settings.dietTargets.kcal} proteinTarget={settings.dietTargets.proteinG} />

      <ul className="mb-2 space-y-3" aria-label="Cardápio do dia">
        {meals.map((m) => (
          <MealCard key={m.id} meal={m} done={done.includes(m.id)} onToggle={() => void toggleMeal(date, m.id)} />
        ))}
      </ul>
      <p className="mb-4 text-sm text-zinc-400">
        Cardápio completo: {menuKcal.kcal.toLocaleString('pt-BR')} kcal e {menuKcal.proteinG} g de proteína. Sem leite
        líquido (iogurte e whey mantidos). As metas mudam em Ajustes.
      </p>

      <FoodChecker />

      <section className="mb-4 rounded-2xl bg-zinc-900 p-4">
        <h2 className="mb-2 text-lg font-semibold">Trocas equivalentes</h2>
        <ul className="divide-y divide-zinc-800">
          {swaps.map((row) => (
            <li key={row.join('|')} className="py-2 text-zinc-200">
              {row.map((item, i) => (
                <span key={item}>
                  {i > 0 && <span className="text-zinc-400"> ↔ </span>}
                  <AvoidText text={item} />
                </span>
              ))}
            </li>
          ))}
        </ul>
      </section>

      <VitaminCLists />

      <p className="text-sm text-zinc-400">
        Como você ainda está crescendo, vale validar a dieta com nutricionista ou médico, principalmente o limite de
        vitamina C.
      </p>
    </>
  )
}
