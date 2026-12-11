import { SYNCED_TABLES, type AppDB } from '../db/db'
import { LOCAL_META_PREFIX } from '../db/repos/backup'
import type { OutboxEntry } from '../types/domain'

/** One record as stored in the cloud. `data` is the record as JSON; null = deleted (tombstone). */
export interface RemoteRecord {
  key: string
  table: string
  pk: string | number
  data: string | null
  /** Client time of the change (ms): the newest change of a record wins. */
  clientAt: number
  /** Server time it was saved, in microseconds: the pull cursor. */
  updatedAt: number
}
export type OutgoingRecord = Omit<RemoteRecord, 'updatedAt'>

/** The cloud side of sync. Firestore in the app; an in-memory fake in tests. */
export interface RemoteStore {
  push(records: OutgoingRecord[]): Promise<void>
  /**
   * Records saved after `after`, ordered by (updatedAt, key), at most `max`. The key breaks ties:
   * every record of one batch gets the same server time.
   */
  pull(after: PullCursor | null, max: number): Promise<RemoteRecord[]>
  deleteAll(): Promise<void>
}

export interface PullCursor {
  at: number
  key: string
}

export const CURSOR_KEY = `${LOCAL_META_PREFIX}syncCursor`
const PAGE = 400
const isSynced = (t: string): boolean => (SYNCED_TABLES as readonly string[]).includes(t)

export async function getCursor(db: AppDB): Promise<PullCursor | null> {
  const v = (await db.meta.get(CURSOR_KEY))?.value
  if (typeof v !== 'string') return null
  const bar = v.indexOf('|')
  const at = Number(v.slice(0, bar))
  return bar > 0 && Number.isFinite(at) ? { at, key: v.slice(bar + 1) } : null
}

function cursorValue(c: PullCursor): string {
  return `${c.at}|${c.key}`
}

/**
 * Brings cloud changes into this device. `db` must be an UNTRACKED instance of the account's database,
 * so applying them doesn't queue them back. Last change wins: a local change still waiting to be sent
 * that is newer than the cloud's is kept; older ones are dropped.
 */
export async function pullChanges(db: AppDB, remote: RemoteStore): Promise<number> {
  let applied = 0
  for (;;) {
    const cursor = await getCursor(db)
    const page = await remote.pull(cursor, PAGE)
    if (page.length === 0) return applied
    await db.transaction('rw', [...SYNCED_TABLES, 'outbox', 'meta'], async () => {
      for (const r of page) {
        if (!isSynced(r.table)) continue
        const pending = await db.outbox.where('key').equals(r.key).toArray()
        if (pending.some((p) => p.at > r.clientAt)) continue
        if (pending.length) await db.outbox.bulkDelete(pending.map((p) => p.seq!))
        const record = parseRecord(r)
        if (record === undefined) continue
        if (record === null) await db.table(r.table).delete(r.pk)
        else await db.table(r.table).put(record)
        applied++
      }
      const last = page.at(-1)
      if (last) await db.meta.put({ key: CURSOR_KEY, value: cursorValue({ at: last.updatedAt, key: last.key }) })
    })
    if (page.length < PAGE) return applied
  }
}

/** null = delete; undefined = unreadable (skipped). */
function parseRecord(r: RemoteRecord): object | null | undefined {
  if (r.data === null) return null
  try {
    const value: unknown = JSON.parse(r.data)
    return value && typeof value === 'object' ? value : undefined
  } catch {
    return undefined
  }
}

/**
 * Sends the queued local changes. Each record goes as it is NOW (or as deleted if it's gone), so
 * several changes to one record become one write. Queue entries are removed only after the cloud
 * confirmed, so a change is never lost if the connection drops halfway.
 */
export async function pushChanges(db: AppDB, remote: RemoteStore): Promise<number> {
  let sent = 0
  for (;;) {
    const entries = await db.outbox.orderBy('seq').limit(PAGE).toArray()
    if (entries.length === 0) return sent
    const latest = new Map<string, OutboxEntry>()
    for (const e of entries) latest.set(e.key, e)
    const records = await db.transaction('r', [...SYNCED_TABLES], () =>
      Promise.all(
        [...latest.values()].map(async (e): Promise<OutgoingRecord> => {
          const current: unknown = isSynced(e.table) ? await db.table(e.table).get(e.pk) : undefined
          return {
            key: e.key,
            table: e.table,
            pk: e.pk,
            data: current === undefined ? null : JSON.stringify(current),
            clientAt: e.at,
          }
        }),
      ),
    )
    await remote.push(records)
    await db.outbox.bulkDelete(entries.map((e) => e.seq!))
    sent += records.length
  }
}

export interface SyncResult {
  pulled: number
  pushed: number
}

/** Pull first, so an older local change never overwrites a newer one from another device. */
export async function syncOnce(db: AppDB, remote: RemoteStore): Promise<SyncResult> {
  const pulled = await pullChanges(db, remote)
  const pushed = await pushChanges(db, remote)
  return { pulled, pushed }
}
