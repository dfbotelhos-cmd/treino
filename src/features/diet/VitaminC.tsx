import { avoidFoods, labelWarning, safeFoods } from '../../db/seed/diet'

/** The doc's vitamin C lists: "evitar" in red, "pode usar" neutral, and the label warning. */
export function VitaminCLists() {
  return (
    <section className="mb-4 rounded-2xl bg-zinc-900 p-4">
      <h2 className="mb-2 text-lg font-semibold">Vitamina C</h2>
      <h3 className="mb-1 text-sm text-zinc-400">Evitar ou limitar</h3>
      <ul className="mb-3 flex flex-wrap gap-1.5" aria-label="Evitar ou limitar">
        {/* "suco cítrico" is in the list only so the checker also finds the singular. */}
        {avoidFoods.filter((f) => f !== 'suco cítrico').map((f) => (
          <li key={f} className="rounded-lg bg-danger/15 px-2 py-1 text-sm font-medium text-danger">
            ⚠ {f}
          </li>
        ))}
      </ul>
      <h3 className="mb-1 text-sm text-zinc-400">Pode usar à vontade</h3>
      <ul className="mb-3 flex flex-wrap gap-1.5" aria-label="Pode usar à vontade">
        {safeFoods.map((f) => (
          <li key={f} className="rounded-lg bg-zinc-800 px-2 py-1 text-sm text-zinc-200">
            {f}
          </li>
        ))}
      </ul>
      <p className="text-sm text-zinc-400">{labelWarning}</p>
    </section>
  )
}
