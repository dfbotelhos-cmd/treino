import { useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { useFinishedSessions } from '../../db/hooks'
import { lastBackupAt } from '../../db/repos/backup'
import { backupOverdueDays } from '../../lib/backup'

/** Shown on "Hoje" after a workout when the last backup is 2+ weeks old. Links to Ajustes → Dados. */
export function BackupReminder() {
  const [now] = useState(() => Date.now())
  const sessions = useFinishedSessions()
  const last = useLiveQuery(async () => ({ at: await lastBackupAt() }))
  if (!sessions || !last) return null
  const days = backupOverdueDays({ lastBackupAt: last.at, firstSessionAt: sessions.at(-1)?.startedAt, now })
  if (days === null) return null
  return (
    <Link
      to="/ajustes#dados"
      className="mb-3 flex min-h-12 items-center rounded-xl bg-warn/15 px-4 py-2 text-sm font-medium text-warn"
    >
      ! {last.at === undefined ? 'Você ainda não fez backup' : `${days} dias sem backup`}. Os treinos só existem neste
      celular — salvar backup →
    </Link>
  )
}
