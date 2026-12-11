import Dexie, { type EntityTable, type Transaction } from 'dexie'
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
import { seedExercises } from './seed/exercises'
import { seedTemplates, seedWeekPlan } from './seed/templates'
import { defaultSettings } from './seed/settings'

export const DB_NAME = 'treino-app'
export const SEED_VERSION = 1

export class AppDB extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>
  templates!: EntityTable<WorkoutTemplate, 'id'>
  weekPlan!: EntityTable<WeekDayPlan, 'day'>
  sessions!: EntityTable<Session, 'id'>
  bodyWeights!: EntityTable<BodyWeight, 'date'>
  dietLogs!: EntityTable<DietLog, 'date'>
  settings!: EntityTable<Settings, 'id'>
  meta!: EntityTable<MetaEntry, 'key'>

  constructor(name = DB_NAME) {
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
      dietLogs: 'date',
      settings: 'id',
      meta: 'key',
    })

    // Runs once, when the database is created for the first time.
    this.on('populate', (tx) => populate(tx))
  }
}

export async function populate(tx: Transaction): Promise<void> {
  await tx.table('exercises').bulkAdd(seedExercises)
  await tx.table('templates').bulkAdd(seedTemplates)
  await tx.table('weekPlan').bulkAdd(seedWeekPlan)
  await tx.table('settings').add(defaultSettings)
  await tx.table('meta').add({ key: 'seedVersion', value: SEED_VERSION })
}

export const db = new AppDB()

/** Ask the browser not to evict our data (important on iOS). */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  if (await navigator.storage.persisted()) return true
  return navigator.storage.persist()
}
