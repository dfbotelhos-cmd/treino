import { useState, type ChangeEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useBodyWeights, useExerciseMap, useFinishedSessions } from '../../db/hooks'
import { createBackup, lastBackupAt, markBackupDone, restoreBackup } from '../../db/repos/backup'
import { backupFileName, backupOverdueDays, parseBackup, type BackupFile } from '../../lib/backup'
import { bodyWeightsCsv, csvFileName, sessionsCsv } from '../../lib/csv'
import { plural } from '../../lib/format'
import { useWorkoutStore } from '../../store/workoutStore'
import { RestoreConfirm } from './RestoreConfirm'
import { saveFile } from './saveFile'

type Message = { kind: 'ok' | 'error'; text: string }

const DAY_MS = 86_400_000
const button = 'flex min-h-12 w-full items-center justify-center rounded-xl px-4 font-semibold'

function lastBackupText(at: number | undefined, now: number): string {
  if (at === undefined) return 'nunca'
  const days = Math.floor((now - at) / DAY_MS)
  const date = new Date(at).toLocaleDateString('pt-BR')
  if (days <= 0) return `hoje (${date})`
  if (days === 1) return `ontem (${date})`
  return `há ${days} dias (${date})`
}

/** Ajustes → Dados: backup/restore in JSON and history in CSV. */
export function DataSection() {
  const sessions = useFinishedSessions()
  const weights = useBodyWeights()
  const exercises = useExerciseMap()
  const last = useLiveQuery(async () => ({ at: await lastBackupAt() }))
  const activeSession = useWorkoutStore((s) => s.session)
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const [busy, setBusy] = useState(false)

  const [now] = useState(() => Date.now())
  const firstAt = sessions?.length ? sessions[sessions.length - 1]?.startedAt : undefined
  const overdue = last ? backupOverdueDays({ lastBackupAt: last.at, firstSessionAt: firstAt, now }) : null

  async function run(task: () => Promise<Message | null>) {
    setBusy(true)
    setMessage(null)
    try {
      setMessage(await task())
    } catch {
      setMessage({ kind: 'error', text: 'Não deu certo. Nada foi alterado; tente de novo.' })
    } finally {
      setBusy(false)
    }
  }

  const exportBackup = () =>
    run(async () => {
      const date = new Date()
      const file = await createBackup(date)
      const name = backupFileName(date)
      if (!(await saveFile(name, JSON.stringify(file), 'application/json'))) return null
      await markBackupDone(date)
      return { kind: 'ok', text: `Backup salvo: ${name}. Guarde fora do celular (Drive, e-mail ou computador).` }
    })

  const exportCsv = (kind: 'series' | 'pesagens') =>
    run(async () => {
      const text = kind === 'series' ? sessionsCsv(sessions ?? [], exercises ?? new Map()) : bodyWeightsCsv(weights ?? [])
      const name = csvFileName(kind, new Date())
      return (await saveFile(name, text, 'text/csv')) ? { kind: 'ok', text: `Arquivo salvo: ${name}.` } : null
    })

  async function pickFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // the same file can be picked again
    if (!file) return
    setMessage(null)
    const result = parseBackup(await file.text())
    if (result.ok) setPending(result.backup)
    else setMessage({ kind: 'error', text: result.error })
  }

  const restore = (backup: BackupFile) =>
    run(async () => {
      await restoreBackup(backup)
      setPending(null)
      const n = backup.data.sessions.filter((s) => s.status === 'finished').length
      return { kind: 'ok', text: `Backup restaurado: ${plural(n, 'treino', 'treinos')} e ${plural(backup.data.bodyWeights.length, 'pesagem', 'pesagens')}.` }
    })

  return (
    <div className="space-y-3">
      <p className={`text-sm ${overdue !== null ? 'text-warn' : 'text-zinc-400'}`}>
        {overdue !== null && '! '}Último backup: {last ? lastBackupText(last.at, now) : '…'}. Os dados ficam só neste
        aparelho: faça backup a cada 2 semanas e sempre antes de trocar de celular.
      </p>

      <button type="button" disabled={busy} onClick={() => void exportBackup()} className={`${button} bg-accent text-zinc-950`}>
        Salvar backup (JSON)
      </button>

      {pending ? (
        <RestoreConfirm
          backup={pending}
          hasActiveWorkout={Boolean(activeSession)}
          busy={busy}
          onConfirm={() => void restore(pending)}
          onCancel={() => setPending(null)}
        />
      ) : (
        <label className={`${button} cursor-pointer bg-zinc-800 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-zinc-50`}>
          Restaurar backup…
          <input type="file" accept=".json,application/json" className="sr-only" disabled={busy} onChange={(e) => void pickFile(e)} />
        </label>
      )}

      {message && (
        <p
          role={message.kind === 'error' ? 'alert' : 'status'}
          className={`rounded-xl p-3 text-sm ${message.kind === 'error' ? 'bg-danger/15 text-danger' : 'bg-zinc-800 text-zinc-200'}`}
        >
          {message.kind === 'error' ? '⚠ ' : '✓ '}
          {message.text}
        </p>
      )}

      <h3 className="pt-2 font-semibold">Exportar histórico (CSV)</h3>
      <p className="text-sm text-zinc-400">Abre no Excel ou no Planilhas Google. Serve para ver os dados, não para restaurar.</p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={busy || !sessions?.length}
          onClick={() => void exportCsv('series')}
          className={`${button} bg-zinc-800 disabled:opacity-50`}
        >
          Séries
        </button>
        <button
          type="button"
          disabled={busy || !weights?.length}
          onClick={() => void exportCsv('pesagens')}
          className={`${button} bg-zinc-800 disabled:opacity-50`}
        >
          Pesagens
        </button>
      </div>
      <p className="text-sm text-zinc-400">
        {plural(sessions?.length ?? 0, 'treino finalizado', 'treinos finalizados')} ·{' '}{plural(weights?.length ?? 0, 'pesagem', 'pesagens')}
      </p>
    </div>
  )
}
