import { useId } from 'react'
import { backupSummary, type BackupFile } from '../../lib/backup'
import { formatShortDate, plural } from '../../lib/format'

interface Props {
  backup: BackupFile
  hasActiveWorkout: boolean
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}

const dateWithYear = (ts: number) => `${formatShortDate(new Date(ts))} ${new Date(ts).getFullYear()}`

/** Shows what is in the file before replacing everything (restoring can't be undone). */
export function RestoreConfirm({ backup, hasActiveWorkout, busy, onConfirm, onCancel }: Props) {
  const titleId = useId()
  const descId = useId()
  const s = backupSummary(backup.data)
  const made = new Date(backup.exportedAt)
  const madeText = Number.isNaN(made.getTime())
    ? ''
    : `Feito em ${made.toLocaleDateString('pt-BR')} às ${made.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.`
  const range = s.firstAt !== undefined && s.lastAt !== undefined ? ` (${dateWithYear(s.firstAt)} a ${dateWithYear(s.lastAt)})` : ''

  return (
    <div role="alertdialog" aria-labelledby={titleId} aria-describedby={descId} className="rounded-xl bg-zinc-800 p-3">
      <p id={titleId} className="font-semibold">
        Restaurar este backup?
      </p>
      <div id={descId} className="mt-1 space-y-1 text-sm text-zinc-300">
        {madeText && <p>{madeText}</p>}
        <p>
          {plural(s.finishedSessions, 'treino', 'treinos')}
          {range} · {plural(s.templates, 'ficha', 'fichas')} · {plural(s.bodyWeights, 'pesagem', 'pesagens')} ·{' '}
          {plural(s.dietDays, 'dia', 'dias')} de dieta
        </p>
        <p className="text-warn">
          ! Isso apaga e substitui todos os dados deste aparelho.
          {hasActiveWorkout && ' O treino em andamento também será substituído.'}
        </p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          autoFocus
          onClick={onCancel}
          disabled={busy}
          className="min-h-12 rounded-xl bg-zinc-700 font-semibold"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="min-h-12 rounded-xl bg-danger font-semibold text-zinc-950"
        >
          Restaurar
        </button>
      </div>
    </div>
  )
}
