import type { Meal } from '../../db/seed/diet'
import { AvoidText } from './AvoidText'

/** One meal of the menu: the whole top of the card marks it as done (48 px+ target). */
export function MealCard({ meal, done, onToggle }: { meal: Meal; done: boolean; onToggle: () => void }) {
  return (
    <li className={`rounded-2xl bg-zinc-900 ${done ? 'ring-1 ring-accent/40' : ''}`}>
      <label className="flex cursor-pointer gap-3 p-4 pb-2">
        <input
          type="checkbox"
          checked={done}
          onChange={onToggle}
          aria-label={`Feito: ${meal.name}`}
          className="mt-0.5 h-7 w-7 shrink-0 accent-accent"
        />
        <span className="min-w-0">
          <span className="block text-sm text-zinc-400">{meal.time}</span>
          <span className="block font-semibold">{meal.name}</span>
          <span className="mt-1 block text-zinc-300">
            <AvoidText text={meal.description} />
          </span>
          <span className="mt-1 block text-sm">
            <strong>{meal.kcal.toLocaleString('pt-BR')} kcal</strong>
            <span className="text-zinc-400"> · {meal.proteinG} g de proteína</span>
          </span>
        </span>
      </label>
      <details className="px-4 pb-3 pl-14">
        <summary className="flex min-h-10 cursor-pointer items-center text-sm text-zinc-400">Por quê</summary>
        <p className="text-sm text-zinc-300">{meal.why}</p>
      </details>
    </li>
  )
}
