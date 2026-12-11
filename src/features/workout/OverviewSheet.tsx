import { Sheet } from '../../components/ui/Sheet'
import type { Exercise, Session } from '../../types/domain'

interface Props {
  session: Session
  exercises: ReadonlyMap<string, Exercise>
  onJump: (entryIndex: number) => void
  onClose: () => void
}

/** All exercises of the session with progress; tap one to go to it (e.g. machine busy, do another first). */
export function OverviewSheet({ session, exercises, onJump, onClose }: Props) {
  return (
    <Sheet title="Exercícios do treino" onClose={onClose}>
      <ol className="space-y-2">
        {session.entries.map((entry, i) => {
          const done = entry.sets.filter(Boolean).length
          const total = entry.sets.length
          const isCurrent = i === session.position.entryIndex
          const grouped = session.templateSnapshot.items[i]?.supersetGroupId
          return (
            <li key={entry.templateItemId}>
              <button
                type="button"
                onClick={() => onJump(i)}
                className={`flex w-full items-center gap-3 rounded-xl p-4 text-left ${
                  isCurrent ? 'bg-zinc-800 ring-2 ring-accent' : 'bg-zinc-900'
                }`}
              >
                <span className="flex-1">
                  <span className="block text-lg font-semibold">
                    {exercises.get(entry.exerciseId)?.name ?? 'Exercício'}
                  </span>
                  <span className="text-sm text-zinc-400">
                    {grouped ? 'Superset · ' : ''}
                    {entry.substitutedFromId ? 'trocado · ' : ''}
                    {entry.note ? '📝 ' : ''}
                  </span>
                </span>
                <span className={`text-lg font-bold tabular-nums ${done === total ? 'text-accent' : ''}`}>
                  {done}/{total}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </Sheet>
  )
}
