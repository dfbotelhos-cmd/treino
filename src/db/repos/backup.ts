import { db } from '../db'
import { applyAccent } from '../../app/theme'
import { makeBackup, type BackupData, type BackupFile } from '../../lib/backup'
import { useWorkoutStore } from '../../store/workoutStore'

const LAST_BACKUP_KEY = 'lastBackupAt'

/** Every table, read in one transaction so the copy is consistent. */
export async function readAllData(): Promise<BackupData> {
  return db.transaction('r', db.tables, async () => ({
    exercises: await db.exercises.toArray(),
    templates: await db.templates.toArray(),
    weekPlan: await db.weekPlan.toArray(),
    sessions: await db.sessions.toArray(),
    bodyWeights: await db.bodyWeights.toArray(),
    dietLogs: await db.dietLogs.toArray(),
    settings: await db.settings.toArray(),
    meta: await db.meta.toArray(),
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
 * Replaces ALL data with the backup's. One transaction: if anything fails, nothing changes.
 * Then refreshes what lives outside the database (workout in progress, accent color).
 */
export async function restoreBackup(backup: BackupFile): Promise<void> {
  const d = backup.data
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
    await db.exercises.bulkAdd(d.exercises)
    await db.templates.bulkAdd(d.templates)
    await db.weekPlan.bulkAdd(d.weekPlan)
    await db.sessions.bulkAdd(d.sessions)
    await db.bodyWeights.bulkAdd(d.bodyWeights)
    await db.dietLogs.bulkAdd(d.dietLogs)
    await db.settings.bulkAdd(d.settings)
    await db.meta.bulkAdd(d.meta)
  })
  applyAccent(d.settings[0]?.accent)
  await useWorkoutStore.getState().load()
}
