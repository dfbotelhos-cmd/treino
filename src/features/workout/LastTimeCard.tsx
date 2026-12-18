import { formatPerformance } from '../../lib/performance'
import type { SetLog } from '../../types/domain'

/** What was done in this exercise last time: the number to beat. undefined = still loading. */
export function LastTimeCard({ last }: { last: SetLog[] | null | undefined }) {
  return (
    <section aria-label="Última vez" className="my-3 rounded-2xl bg-zinc-900 p-3">
      <p className="text-zinc-400">
        Última vez:{' '}
        <strong className="text-lg text-zinc-50">
          {last === undefined ? '…' : last ? formatPerformance(last) : 'primeira vez'}
        </strong>
      </p>
    </section>
  )
}
