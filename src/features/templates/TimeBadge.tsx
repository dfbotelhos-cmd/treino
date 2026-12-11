import { estimateTemplateSeconds, formatMinutes } from '../../lib/time'
import type { WorkoutTemplate } from '../../types/domain'

export function TimeBadge({ template }: { template: WorkoutTemplate }) {
  const seconds = estimateTemplateSeconds(template.items)
  const limit = template.timeLimitMin
  const over = limit !== undefined && seconds > limit * 60
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${
        over ? 'bg-danger/20 text-danger' : 'bg-zinc-800 text-zinc-100'
      }`}
    >
      ⏱ {formatMinutes(seconds)}
      {limit !== undefined && <span className="ml-1 font-normal text-zinc-400">/ {limit} min</span>}
    </span>
  )
}
