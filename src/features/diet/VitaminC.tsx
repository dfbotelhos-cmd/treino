import { useId, useState } from 'react'
import { avoidFoods, labelWarning, safeFoods } from '../../db/seed/diet'
import { findAvoided, needsLabelCheck } from '../../lib/diet'
import { normalizeText } from '../../lib/text'
import { AvoidText } from './AvoidText'

/** "Posso comer?": any food typed is checked against the avoid list. */
export function FoodChecker() {
  const id = useId()
  const [text, setText] = useState('')
  const avoided = findAvoided(text, avoidFoods)
  const label = needsLabelCheck(text)
  const safe = safeFoods.some((f) => normalizeText(text) === normalizeText(f))

  return (
    <section aria-label="Posso comer?" className="mb-4 rounded-2xl bg-zinc-900 p-4">
      <label htmlFor={id} className="mb-1 block font-semibold">
        Posso comer?
      </label>
      <input
        id={id}
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Ex.: suco de laranja"
        autoComplete="off"
        className="min-h-12 w-full rounded-xl bg-zinc-800 px-3 text-base"
      />
      {text.trim() && (
        <div role="status" className="mt-3 space-y-2 text-sm">
          {avoided.length > 0 ? (
            <p className="rounded-xl bg-danger/15 p-3 text-danger">
              ⚠ <strong>Evite:</strong> {avoided.join(', ')}. Está na lista de vitamina C.
              <span className="mt-1 block text-zinc-200">
                <AvoidText text={text} />
              </span>
            </p>
          ) : (
            <p className="rounded-xl bg-zinc-800 p-3 text-zinc-200">
              {safe ? '✓ Pode usar à vontade.' : '✓ Não está na lista de evitar.'}
            </p>
          )}
          {label && <p className="rounded-xl bg-warn/15 p-3 text-warn">! {labelWarning}</p>}
        </div>
      )}
    </section>
  )
}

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
