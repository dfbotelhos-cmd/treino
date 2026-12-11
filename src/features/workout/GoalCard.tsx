import { formatPerformance } from '../../lib/performance'
import { formatTarget, type ProgressionSuggestion, type SuggestionKind } from '../../lib/progression'
import type { SetLog, TemplateItem } from '../../types/domain'

const BADGE: Record<SuggestionKind, { text: string; className: string } | null> = {
  increase: { text: '↑ Subir carga', className: 'bg-accent text-zinc-950' },
  decrease: { text: '↓ Reduzir carga', className: 'bg-warn text-zinc-950' },
  deload: { text: 'Deload', className: 'bg-zinc-700 text-zinc-100' },
  keep: null,
  first: null,
}

interface Props {
  last: SetLog[] | null | undefined
  suggestion: ProgressionSuggestion | undefined
  item: Pick<TemplateItem, 'sets' | 'repMin' | 'repMax'>
}

/** "Última vez" + "Meta de hoje" (double progression) with the reason in one sentence. */
export function GoalCard({ last, suggestion, item }: Props) {
  const badge = suggestion ? BADGE[suggestion.kind] : null
  return (
    <section aria-label="Meta de hoje" className="my-3 rounded-2xl bg-zinc-900 p-3">
      <p className="text-zinc-400">
        Última vez: <strong className="text-zinc-100">{last === undefined ? '…' : last ? formatPerformance(last) : 'primeira vez'}</strong>
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <p className="text-zinc-400">
          Meta de hoje:{' '}
          <strong className="text-lg text-zinc-50">{suggestion ? formatTarget(item, suggestion.weightKg) : '…'}</strong>
        </p>
        {badge && <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${badge.className}`}>{badge.text}</span>}
      </div>
      {suggestion && <p className="mt-1 text-sm text-zinc-300">{suggestion.reason}</p>}
    </section>
  )
}
