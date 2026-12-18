import Dexie, { type EntityTable, type Transaction } from 'dexie'
import type {
  BodyWeight,
  Exercise,
  MetaEntry,
  OutboxEntry,
  Profile,
  Session,
  Settings,
  WeekDayPlan,
  WorkoutTemplate,
} from '../types/domain'
import { changeTracking } from './changeTracking'
import { seedExercises } from './seed/exercises'
import { defaultSettings } from './seed/settings'

/** Database used without an account (before login existed, or when the cloud is not configured). */
export const DB_NAME = 'treino-app'
export const SEED_VERSION = 1

/** Each account has its own database on the device, so two people can share a phone. */
export function accountDbName(uid: string): string {
  return `treino-u-${uid}`
}

/** Tables that go to the cloud. `meta` stays on the device (sync cursor, last backup…). */
export const SYNCED_TABLES = [
  'exercises',
  'templates',
  'weekPlan',
  'sessions',
  'bodyWeights',
  'settings',
  'profile',
] as const
export type SyncedTable = (typeof SYNCED_TABLES)[number]

export class AppDB extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>
  templates!: EntityTable<WorkoutTemplate, 'id'>
  weekPlan!: EntityTable<WeekDayPlan, 'day'>
  sessions!: EntityTable<Session, 'id'>
  bodyWeights!: EntityTable<BodyWeight, 'date'>
  settings!: EntityTable<Settings, 'id'>
  meta!: EntityTable<MetaEntry, 'key'>
  profile!: EntityTable<Profile, 'id'>
  outbox!: EntityTable<OutboxEntry, 'seq'>

  constructor(name = DB_NAME, opts: { track?: boolean } = {}) {
    super(name)
    /*
     * Schema history. NEVER edit an existing version: add a new
     * this.version(n + 1).stores({...}).upgrade(tx => ...) so data is migrated, not wiped.
     */
    this.version(1).stores({
      exercises: 'id, name, primaryMuscle',
      templates: 'id, order',
      weekPlan: 'day',
      sessions: 'id, templateId, startedAt, status, *exerciseIds',
      bodyWeights: 'date',
      // Diet check-ins, from before Vortex Progression: no screen uses them, kept so nothing is wiped.
      dietLogs: 'date',
      settings: 'id',
      meta: 'key',
    })
    // v2: accounts. Profile (consent, later the onboarding answers) and the queue of changes for the cloud.
    this.version(2).stores({ profile: 'id', outbox: '++seq, key' })

    // Only account databases queue changes for the cloud.
    if (opts.track) this.use(changeTracking(SYNCED_TABLES))

    // Runs once, when the database is created for the first time.
    this.on('populate', (tx) => populate(tx))
  }
}

export async function populate(tx: Transaction): Promise<void> {
  await tx.table('exercises').bulkAdd(seedExercises)
  // No fichas: each person builds their own ("Monte seu treino"). The week starts all rest.
  await tx.table('weekPlan').bulkAdd([0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, templateId: null })))
  await tx.table('settings').add(defaultSettings)
  await tx.table('meta').add({ key: 'seedVersion', value: SEED_VERSION })
}

/**
 * The database the app is using now. `let` on purpose: ES modules export live bindings, so after
 * openAccountDb() every `db.…` in the app reads the account's database.
 */
export let db = new AppDB()

/** Switches the whole app to one account's database (opened, seeded on first use, changes tracked). */
export async function openAccountDb(uid: string): Promise<AppDB> {
  const next = new AppDB(accountDbName(uid), { track: true })
  await next.open()
  if (db !== next) db.close()
  db = next
  return next
}

/** Back to the database without account (tests, or after deleting an account). */
export function openLocalDb(): AppDB {
  db.close()
  db = new AppDB()
  return db
}

/** Ask the browser not to evict our data (important on iOS). */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}
