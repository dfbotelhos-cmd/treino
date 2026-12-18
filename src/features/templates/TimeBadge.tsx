import { estimateTemplateSeconds, formatMinutes } from '../../lib/time'
import type { WorkoutTemplate } from '../../types/domain'

/** Estimated length of a ficha (sets, execution and rests). */
export function TimeBadge({ template }: { template: WorkoutTemplate }) {
  return (
    <span className="inline-flex items-center rounded-full bg-zinc-800 px-3 py-1 text-sm font-semibold text-zinc-100">
      ⏱ {formatMinutes(estimateTemplateSeconds(template.items))}
    </span>
  )
}
