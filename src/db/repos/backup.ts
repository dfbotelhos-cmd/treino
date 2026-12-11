import { db, type AppDB } from '../db'
import { applyAccent } from '../../app/theme'
import { BACKUP_TABLES, makeBackup, type BackupData, type BackupFile } from '../../lib/backup'
import { useWorkoutStore } from '../../store/workoutStore'

const LAST_BACKUP_KEY = 'lastBackupAt'
/** Device-only bookkeeping (sync cursor, account choices): never goes into a backup, never replaced by one. */
export const LOCAL_META_PREFIX = 'local.'
const isLocalMeta = (key: string) => key.startsWith(LOCAL_META_PREFIX)

/** Every backed-up table, read in one transaction so the copy is consistent. */
export async function readAllData(source: AppDB = db): Promise<BackupData> {
  return source.transaction('r', [...BACKUP_TABLES], async () => ({
    exercises: await source.exercises.toArray(),
    templates: await source.templates.toArray(),
    weekPlan: await source.weekPlan.toArray(),
    sessions: await source.sessions.toArray(),
    bodyWeights: await source.bodyWeights.toArray(),
    dietLogs: await source.dietLogs.toArray(),
    settings: await source.settings.toArray(),
    meta: (await source.meta.toArray()).filter((m) => !isLocalMeta(m.key)),
  }))
}

/** Builds the backup file. It already says it was made now, so a restored phone doesn't nag right away. */
export async function createBackup(now = new Date()): Promise<BackupFile> {
  const data = await readAllData()
  data.meta = [...data.meta.filter((m) => m.key !== LAST_BACKUP_KEY), { key: LAST_BACKUP_KEY, value: now.getTime() }]
  return makeBackup(data, now)
}

/** Call once the file was really saved or shared (for the reminder). */
export async function markBackupDone(now = new Date()): Promise<void> {
  await db.meta.put({ key: LAST_BACKUP_KEY, value: now.getTime() })
}

export async function lastBackupAt(): Promise<number | undefined> {
  const entry = await db.meta.get(LAST_BACKUP_KEY)
  return typeof entry?.value === 'number' ? entry.value : undefined
}

/**
 * Replaces ALL backed-up data with the backup's. One transaction: if anything fails, nothing changes.
 * Profile, the cloud queue and device-only meta are kept. In an account, every change is queued for the cloud.
 */
export async function replaceAllData(data: BackupData, target: AppDB = db): Promise<void> {
  await target.transaction('rw', [...BACKUP_TABLES], async () => {
    const keep = (await target.meta.toArray()).filter((m) => isLocalMeta(m.key))
    await Promise.all(BACKUP_TABLES.map((t) => target.table(t).clear()))
    await target.exercises.bulkAdd(data.exercises)
    await target.templates.bulkAdd(data.templates)
    await target.weekPlan.bulkAdd(data.weekPlan)
    await target.sessions.bulkAdd(data.sessions)
    await target.bodyWeights.bulkAdd(data.bodyWeights)
    await target.dietLogs.bulkAdd(data.dietLogs)
    await target.settings.bulkAdd(data.settings)
    await target.meta.bulkAdd([...data.meta.filter((m) => !isLocalMeta(m.key)), ...keep])
  })
}

/** Restores a backup file, then refreshes what lives outside the database (workout in progress, accent color). */
export async function restoreBackup(backup: BackupFile): Promise<void> {
  await replaceAllData(backup.data)
  applyAccent(backup.data.settings[0]?.accent)
  await useWorkoutStore.getState().load()
}
