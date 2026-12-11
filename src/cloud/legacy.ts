import Dexie from 'dexie'
import { AppDB, DB_NAME, accountDbName } from '../db/db'
import { LOCAL_META_PREFIX, readAllData, replaceAllData } from '../db/repos/backup'

/** Data saved on this device before accounts existed (the database without account). */
export interface LegacySummary {
  sessions: number
  bodyWeights: number
  dietDays: number
}

/** In the account's database: what this account chose ('imported' | 'skipped'). */
const CHOICE_KEY = `${LOCAL_META_PREFIX}legacyChoice`
/** In the old database: which account took its data (so other accounts on the phone aren't offered it). */
const IMPORTED_BY_KEY = `${LOCAL_META_PREFIX}importedBy`

async function withLegacy<T>(fn: (legacy: AppDB) => Promise<T>): Promise<T | null> {
  if (!(await Dexie.exists(DB_NAME))) return null
  const legacy = new AppDB(DB_NAME)
  try {
    return await fn(legacy)
  } finally {
    legacy.close()
  }
}

const finishedCount = (db: AppDB) => db.sessions.where('status').equals('finished').count()

/**
 * Offer to bring the old data into this account? Only once per account, only if nobody took it yet,
 * and only while the account has no workouts or weigh-ins of its own.
 */
export async function legacyOffer(account: AppDB): Promise<LegacySummary | null> {
  if (await account.meta.get(CHOICE_KEY)) return null
  const summary = await withLegacy(async (legacy) => {
    if (await legacy.meta.get(IMPORTED_BY_KEY)) return null
    const s = {
      sessions: await finishedCount(legacy),
      bodyWeights: await legacy.bodyWeights.count(),
      dietDays: await legacy.dietLogs.count(),
    }
    return s.sessions + s.bodyWeights + s.dietDays > 0 ? s : null
  })
  if (!summary) return null
  const own = (await finishedCount(account)) + (await account.bodyWeights.count())
  return own === 0 ? summary : null
}

/** Copies everything (workouts, templates, weigh-ins, diet, settings) into the account; it then goes to the cloud. */
export async function importLegacy(account: AppDB, uid: string): Promise<void> {
  await withLegacy(async (legacy) => {
    await replaceAllData(await readAllData(legacy), account)
    await legacy.meta.put({ key: IMPORTED_BY_KEY, value: uid })
  })
  await account.meta.put({ key: CHOICE_KEY, value: 'imported' })
}

export async function skipLegacy(account: AppDB): Promise<void> {
  await account.meta.put({ key: CHOICE_KEY, value: 'skipped' })
}

/** After deleting an account: its database, and the old one too if this account took its data. */
export async function deleteLocalAccountData(uid: string): Promise<void> {
  await Dexie.delete(accountDbName(uid))
  const importedBy = await withLegacy(async (legacy) => (await legacy.meta.get(IMPORTED_BY_KEY))?.value)
  if (importedBy === uid) await Dexie.delete(DB_NAME)
}
