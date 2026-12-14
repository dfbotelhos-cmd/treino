import { markAvoided } from '../../lib/diet'

export interface AvoidRule {
  /** Words to mark in red (vitamin C list, or allergens and foods the person doesn't eat). */
  terms: readonly string[]
  /** Read by screen readers after each marked word: "(evitar: …)". */
  reason: string
}

/** Text with every food to avoid in red, plus a ⚠ so it is not color alone. */
export function AvoidText({ text, rule }: { text: string; rule: AvoidRule }) {
  return (
    <>
      {markAvoided(text, rule.terms).map((part, i) =>
        part.avoid ? (
          <mark key={i} className="rounded bg-danger/15 px-0.5 font-semibold text-danger">
            {part.text}
            <span aria-hidden="true">⚠</span>
            <span className="sr-only"> (evitar: {rule.reason})</span>
          </mark>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  )
}
