import { useState } from 'react'
import { PageHeader } from '../../components/ui/PageHeader'
import { avoidFoods, labelWarning, meals as docMeals, safeFoods, swaps as docSwaps } from '../../db/seed/diet'
import { useDoneMeals, useSettings } from '../../db/hooks'
import { toggleMeal } from '../../db/repos/dietLogs'
import { dayTotals, mealsFromPlan } from '../../lib/diet'
import { toIsoDate } from '../../lib/dates'
import { formatWeekdayDate } from '../../lib/format'
import { ALLERGEN_LABELS } from '../../lib/plan/foods'
import type { DietPlan } from '../../types/plan'
import { AvoidText, type AvoidRule } from './AvoidText'
import { DayTotalsCard } from './DayTotalsCard'
import { FoodChecker } from './FoodChecker'
import { MealCard } from './MealCard'
import { VitaminCLists } from './VitaminC'

const VITAMIN_C: AvoidRule = { terms: avoidFoods, reason: 'vitamina C' }

/**
 * Today's menu: the one built from the first questions, or the diet doc's when there is none.
 * Mark meals as done, totals vs targets, swaps and the "evitar" filter.
 */
export default function DietPage() {
  const [today] = useState(() => new Date())
  const date = toIsoDate(today)
  const done = useDoneMeals(date)
  const settings = useSettings()
  if (!done || !settings) return <PageHeader title="Dieta" subtitle="Carregando…" />

  const plan = settings.dietPlan
  const meals = plan ? mealsFromPlan(plan) : docMeals
  const swaps = plan ? plan.swaps : docSwaps
  const rule: AvoidRule = plan ? { terms: plan.avoidTerms, reason: 'fora do seu cardápio' } : VITAMIN_C
  const totals = dayTotals(meals, done)
  const menuKcal = dayTotals(meals, meals.map((m) => m.id))

  return (
    <>
      <PageHeader
        title="Dieta"
        subtitle={`Hoje, ${formatWeekdayDate(today)} · ${totals.done} de ${meals.length} refeições`}
      />
      <DayTotalsCard totals={totals} kcalTarget={settings.dietTargets.kcal} proteinTarget={settings.dietTargets.proteinG} />

      {plan && <AllergyChips plan={plan} />}

      <ul className="mb-2 space-y-3" aria-label="Cardápio do dia">
        {meals.map((m) => (
          <MealCard key={m.id} meal={m} done={done.includes(m.id)} rule={rule} onToggle={() => void toggleMeal(date, m.id)} />
        ))}
      </ul>
      <p className="mb-4 text-sm text-zinc-400">
        Cardápio completo: {menuKcal.kcal.toLocaleString('pt-BR')} kcal e {menuKcal.proteinG} g de proteína.{' '}
        {plan ? 'Para mudar o cardápio, refaça as perguntas em Ajustes.' : 'Sem leite líquido (iogurte e whey mantidos).'}{' '}
        As metas mudam em Ajustes.
      </p>

      {plan ? (
        plan.avoidTerms.length > 0 && (
          <FoodChecker
            rule={rule}
            avoidNote="Está fora do seu cardápio (alergia ou alimento que você não come)."
            labelNote={plan.allergies.length ? 'Industrializado: confira no rótulo a parte "ALÉRGICOS: CONTÉM…".' : null}
          />
        )
      ) : (
        <FoodChecker rule={VITAMIN_C} avoidNote="Está na lista de vitamina C." safe={safeFoods} labelNote={labelWarning} />
      )}

      <section className="mb-4 rounded-2xl bg-zinc-900 p-4">
        <h2 className="mb-2 text-lg font-semibold">Trocas equivalentes</h2>
        <ul className="divide-y divide-zinc-800">
          {swaps.map((row) => (
            <li key={row.join('|')} className="py-2 text-zinc-200">
              {row.map((item, i) => (
                <span key={item}>
                  {i > 0 && <span className="text-zinc-400"> ↔ </span>}
                  <AvoidText text={item} rule={rule} />
                </span>
              ))}
            </li>
          ))}
        </ul>
      </section>

      {plan ? (
        <ul className="space-y-2 text-sm text-zinc-400">
          {plan.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      ) : (
        <>
          <VitaminCLists />
          <p className="text-sm text-zinc-400">
            Como você ainda está crescendo, vale validar a dieta com nutricionista ou médico, principalmente o limite
            de vitamina C.
          </p>
        </>
      )}
    </>
  )
}

function AllergyChips({ plan }: { plan: DietPlan }) {
  if (!plan.allergies.length) return null
  return (
    <section className="mb-3" aria-label="Alergias">
      <ul className="flex flex-wrap gap-1.5">
        {plan.allergies.map((a) => (
          <li key={a} className="rounded-lg bg-danger/15 px-2 py-1 text-sm font-medium text-danger">
            ⚠ Sem {ALLERGEN_LABELS[a].toLowerCase()}
          </li>
        ))}
      </ul>
    </section>
  )
}
