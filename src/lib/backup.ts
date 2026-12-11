/*
 * Backup file: every table of the database in one JSON, so changing phones loses nothing.
 * Pure: reading/writing the database is in db/repos/backup.ts.
 */
import type {
  BodyWeight,
  DietLog,
  Exercise,
  MetaEntry,
  Session,
  Settings,
  WeekDayPlan,
  WorkoutTemplate,
} from '../types/domain'

export const BACKUP_FORMAT = 'treino-backup'
/** Bump when the file layout changes; parseBackup must keep reading older versions. */
export const BACKUP_VERSION = 1

export interface BackupData {
  exercises: Exercise[]
  templates: WorkoutTemplate[]
  weekPlan: WeekDayPlan[]
  sessions: Session[]
  bodyWeights: BodyWeight[]
  dietLogs: DietLog[]
  settings: Settings[]
  meta: MetaEntry[]
}

export const BACKUP_TABLES = [
  'exercises',
  'templates',
  'weekPlan',
  'sessions',
  'bodyWeights',
  'dietLogs',
  'settings',
  'meta',
] as const satisfies readonly (keyof BackupData)[]

export interface BackupFile {
  format: typeof BACKUP_FORMAT
  version: number
  /** ISO timestamp. */
  exportedAt: string
  data: BackupData
}

export function makeBackup(data: BackupData, now: Date): BackupFile {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), data }
}

/** "treino-backup-2026-12-11.json" (local date). */
export function backupFileName(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `treino-backup-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`
}

export type ParseResult = { ok: true; backup: BackupFile } | { ok: false; error: string }

type Rec = Record<string, unknown>
const isObj = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isIsoDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)

/** Minimum shape of each record: its key and the fields the screens rely on. */
const RECORD_CHECKS: Record<keyof BackupData, (r: Rec) => boolean> = {
  exercises: (r) => isStr(r.id) && isStr(r.name) && isStr(r.primaryMuscle) && Array.isArray(r.secondaryMuscles),
  templates: (r) => isStr(r.id) && isStr(r.name) && Array.isArray(r.items),
  weekPlan: (r) => isNum(r.day) && r.day >= 0 && r.day <= 6 && (r.templateId === null || isStr(r.templateId)),
  sessions: (r) =>
    isStr(r.id) && isStr(r.templateId) && isNum(r.startedAt) && isStr(r.status) && Array.isArray(r.entries) &&
    Array.isArray(r.exerciseIds) && isObj(r.templateSnapshot),
  bodyWeights: (r) => isIsoDate(r.date) && isNum(r.kg),
  dietLogs: (r) => isIsoDate(r.date) && Array.isArray(r.doneMealIds),
  settings: (r) => r.id === 'app' && isObj(r.loadIncrements) && isObj(r.dietTargets) && isObj(r.bodyWeightGoal),
  meta: (r) => isStr(r.key),
}

const TABLE_LABELS: Record<keyof BackupData, string> = {
  exercises: 'exercícios',
  templates: 'fichas',
  weekPlan: 'plano da semana',
  sessions: 'treinos',
  bodyWeights: 'pesagens',
  dietLogs: 'dieta',
  settings: 'ajustes',
  meta: 'controle',
}

/** Reads and checks a backup file. Errors are in pt-BR, ready to show. */
export function parseBackup(text: string): ParseResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'O arquivo não é um JSON válido. Escolha o arquivo treino-backup-….json.' }
  }
  if (!isObj(raw) || raw.format !== BACKUP_FORMAT) {
    return { ok: false, error: 'Este arquivo não é um backup do Treino.' }
  }
  if (!isNum(raw.version) || raw.version < 1) return { ok: false, error: 'Backup sem versão: arquivo danificado.' }
  if (raw.version > BACKUP_VERSION) {
    return { ok: false, error: 'Backup feito por uma versão mais nova do app. Atualize o app e tente de novo.' }
  }
  if (!isObj(raw.data)) return { ok: false, error: 'Backup sem dados: arquivo danificado.' }
  const data = raw.data
  for (const table of BACKUP_TABLES) {
    const rows = data[table]
    if (!Array.isArray(rows) || !rows.every((r) => isObj(r) && RECORD_CHECKS[table](r))) {
      return { ok: false, error: `Arquivo danificado: ${TABLE_LABELS[table]} com dados inválidos.` }
    }
  }
  if ((data.settings as unknown[]).length !== 1) return { ok: false, error: 'Arquivo danificado: ajustes ausentes.' }
  if (!(data.exercises as unknown[]).length) return { ok: false, error: 'Arquivo danificado: nenhum exercício.' }

  return {
    ok: true,
    backup: {
      format: BACKUP_FORMAT,
      version: raw.version,
      exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
      data: data as unknown as BackupData,
    },
  }
}

/** The data lives only on this phone, so the app reminds to back up every 2 weeks of training. */
export const BACKUP_REMIND_DAYS = 14
const DAY_MS = 86_400_000

/**
 * Days since the last backup (or since the first workout, if there was never one),
 * when that is at least BACKUP_REMIND_DAYS; otherwise null. No workouts yet = nothing to lose = null.
 */
export function backupOverdueDays(opts: { lastBackupAt?: number; firstSessionAt?: number; now: number }): number | null {
  if (opts.firstSessionAt === undefined) return null
  const since = opts.lastBackupAt ?? opts.firstSessionAt
  const days = Math.floor((opts.now - since) / DAY_MS)
  return days >= BACKUP_REMIND_DAYS ? days : null
}

export interface BackupSummary {
  finishedSessions: number
  firstAt?: number
  lastAt?: number
  templates: number
  bodyWeights: number
  dietDays: number
}

export function backupSummary(data: BackupData): BackupSummary {
  const finished = data.sessions.filter((s) => s.status === 'finished').map((s) => s.startedAt)
  return {
    finishedSessions: finished.length,
    firstAt: finished.length ? Math.min(...finished) : undefined,
    lastAt: finished.length ? Math.max(...finished) : undefined,
    templates: data.templates.length,
    bodyWeights: data.bodyWeights.length,
    dietDays: data.dietLogs.filter((d) => d.doneMealIds.length > 0).length,
  }
}
