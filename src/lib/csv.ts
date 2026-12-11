/*
 * CSV export for spreadsheets. ";" between columns and "," as decimal mark, like Excel and
 * Google Sheets expect in Portuguese, plus a UTF-8 BOM so accents open correctly in Excel.
 */
import type { BodyWeight, Exercise, Session } from '../types/domain'
import { withMovingAverage } from './bodyWeight'
import { toIsoDate } from './dates'
import { epley1RM } from './oneRm'

type Cell = string | number | null | undefined

const SEP = ';'
const BOM = String.fromCharCode(0xfeff)

function formatNumber(n: number): string {
  return String(Math.round(n * 100) / 100).replace('.', ',')
}

export function csvCell(value: Cell): string {
  if (value === null || value === undefined) return ''
  let text = typeof value === 'number' ? formatNumber(value) : value
  // A typed note starting with = + - @ must stay text, never become a spreadsheet formula.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function toCsv(header: readonly string[], rows: readonly (readonly Cell[])[]): string {
  return BOM + [header, ...rows].map((row) => row.map(csvCell).join(SEP)).join('\r\n') + '\r\n'
}

function timeOf(ts: number): string {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export const SESSIONS_CSV_HEADER = [
  'Data',
  'Hora',
  'Treino',
  'Deload',
  'Exercício',
  'No lugar de',
  'Série',
  'Carga (kg)',
  'Reps',
  'RIR',
  '1RM est. (kg)',
  'Observação',
] as const

/** One row per set done in finished workouts, oldest first. */
export function sessionsCsv(sessions: readonly Session[], exercises: ReadonlyMap<string, Exercise>): string {
  const name = (id: string | undefined) => (id ? (exercises.get(id)?.name ?? id) : '')
  const rows: Cell[][] = []
  const finished = sessions.filter((s) => s.status === 'finished').sort((a, b) => a.startedAt - b.startedAt)
  for (const s of finished) {
    for (const entry of s.entries) {
      let noteWritten = false
      entry.sets.forEach((set, i) => {
        if (!set) return
        rows.push([
          toIsoDate(new Date(s.startedAt)),
          timeOf(s.startedAt),
          s.templateSnapshot.name,
          s.isDeload ? 'sim' : 'não',
          name(entry.exerciseId),
          name(entry.substitutedFromId),
          i + 1,
          set.weightKg,
          set.reps,
          set.rir,
          set.weightKg > 0 ? epley1RM(set.weightKg, set.reps) : null,
          noteWritten ? '' : entry.note.trim(),
        ])
        noteWritten = true
      })
    }
  }
  return toCsv(SESSIONS_CSV_HEADER, rows)
}

export const WEIGHTS_CSV_HEADER = ['Data', 'Peso (kg)', 'Média 4 semanas (kg)'] as const

export function bodyWeightsCsv(entries: readonly BodyWeight[]): string {
  return toCsv(
    WEIGHTS_CSV_HEADER,
    withMovingAverage(entries).map((p) => [p.date, p.kg, p.avgKg]),
  )
}

/** "treino-series-2026-12-11.csv" */
export function csvFileName(kind: 'series' | 'pesagens', now: Date): string {
  return `treino-${kind}-${toIsoDate(now)}.csv`
}
