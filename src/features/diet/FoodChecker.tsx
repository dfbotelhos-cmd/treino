import { useId, useState } from 'react'
import { findAvoided, needsLabelCheck } from '../../lib/diet'
import { normalizeText } from '../../lib/text'
import { AvoidText, type AvoidRule } from './AvoidText'

interface Props {
  rule: AvoidRule
  /** Why a food is on the list, after "Evite: …". */
  avoidNote: string
  /** Foods known to be fine (the doc's "pode usar" list). */
  safe?: readonly string[]
  /** Shown for packaged foods (granola, whey…); null when labels don't matter. */
  labelNote: string | null
}

/** "Posso comer?": any food typed is checked against the avoid list. */
export function FoodChecker({ rule, avoidNote, safe = [], labelNote }: Props) {
  const id = useId()
  const [text, setText] = useState('')
  const avoided = findAvoided(text, rule.terms)
  const label = labelNote !== null && needsLabelCheck(text)
  const isSafe = safe.some((f) => normalizeText(text) === normalizeText(f))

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
              ⚠ <strong>Evite:</strong> {avoided.join(', ')}. {avoidNote}
              <span className="mt-1 block text-zinc-200">
                <AvoidText text={text} rule={rule} />
              </span>
            </p>
          ) : (
            <p className="rounded-xl bg-zinc-800 p-3 text-zinc-200">
              {isSafe ? '✓ Pode usar à vontade.' : '✓ Não está na lista de evitar.'}
            </p>
          )}
          {label && <p className="rounded-xl bg-warn/15 p-3 text-warn">! {labelNote}</p>}
        </div>
      )}
    </section>
  )
}
