import type { DBCore, DBCoreMutateRequest, DBCoreMutateResponse, DBCoreTable, Middleware } from 'dexie'
import type { OutboxEntry } from '../types/domain'

export const OUTBOX = 'outbox'

export function outboxKey(table: string, pk: string | number): string {
  return `${table}~${typeof pk === 'number' ? `#${pk}` : pk}`
}

/**
 * Dexie middleware: every write to a synced table also writes an outbox entry, in the SAME transaction,
 * so a change can never be saved without being queued for the cloud (or the other way round).
 * Writes made while the database is created (the seed) are not queued: every device has the same seed.
 */
export function changeTracking(synced: readonly string[], now: () => number = Date.now): Middleware<DBCore> {
  const isSynced = (name: string) => synced.includes(name)
  return {
    stack: 'dbcore',
    name: 'changeTracking',
    create(down) {
      return {
        ...down,
        transaction(stores, mode, options) {
          const needsOutbox = mode === 'readwrite' && stores.some(isSynced) && !stores.includes(OUTBOX)
          return down.transaction(needsOutbox ? [...stores, OUTBOX] : stores, mode, options)
        },
        table(name) {
          const table = down.table(name)
          if (!isSynced(name)) return table
          return { ...table, mutate: (req) => trackedMutate(table, down.table(OUTBOX), name, req, now) }
        },
      }
    },
  }
}

async function trackedMutate(
  table: DBCoreTable,
  outbox: DBCoreTable,
  name: string,
  req: DBCoreMutateRequest,
  now: () => number,
): Promise<DBCoreMutateResponse> {
  if ((req.trans as unknown as IDBTransaction).mode === 'versionchange') return table.mutate(req)

  let rangeKeys: unknown[] = []
  if (req.type === 'deleteRange') {
    const found = await table.query({
      trans: req.trans,
      values: false,
      query: { index: table.schema.primaryKey, range: req.range },
    })
    rangeKeys = found.result
  }

  const res = await table.mutate(req)
  const at = now()
  const entries: OutboxEntry[] = []
  const push = (pk: unknown, op: OutboxEntry['op']) => {
    if (typeof pk !== 'string' && typeof pk !== 'number') return
    entries.push({ key: outboxKey(name, pk), table: name, pk, op, at })
  }

  if (req.type === 'add' || req.type === 'put') {
    const extract = table.schema.primaryKey.extractKey
    req.values.forEach((value, i) => {
      if (res.failures[i]) return
      push(res.results?.[i] ?? req.keys?.[i] ?? extract?.(value), 'put')
    })
  } else if (req.type === 'delete') {
    req.keys.forEach((pk) => push(pk, 'delete'))
  } else {
    rangeKeys.forEach((pk) => push(pk, 'delete'))
  }

  if (entries.length) await outbox.mutate({ type: 'add', trans: req.trans, values: entries })
  return res
}
