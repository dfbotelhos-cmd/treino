import { avoidFoods } from '../../db/seed/diet'
import { markAvoided } from '../../lib/diet'

/** Text with every food from the vitamin C "evitar" list in red, plus a ⚠ so it is not color alone. */
export function AvoidText({ text }: { text: string }) {
  return (
    <>
      {markAvoided(text, avoidFoods).map((part, i) =>
        part.avoid ? (
          <mark key={i} className="rounded bg-danger/15 px-0.5 font-semibold text-danger">
            {part.text}
            <span aria-hidden="true">⚠</span>
            <span className="sr-only"> (evitar: vitamina C)</span>
          </mark>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  )
}
