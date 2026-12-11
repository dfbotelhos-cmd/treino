import { afterEach, describe, expect, it } from 'vitest'
import Dexie from 'dexie'
import { AppDB } from './db'
import { outboxKey } from './changeTracking'
import { readAllData, replaceAllData } from './repos/backup'

const opened: AppDB[] = []
let n = 0
function makeDb(track: boolean): AppDB {
  const db = new AppDB(`track-test-${++n}`, { track })
  opened.push(db)
  return db
}

afterEach(async () => {
  for (const db of opened.splice(0)) {
    db.close()
    await Dexie.delete(db.name)
  }
})

describe('change tracking (outbox for the cloud)', () => {
  it('does not queue the seed: every device starts with the same one', async () => {
    const db = makeDb(true)
    await db.open()
    expect(await db.exercises.count()).toBeGreaterThan(0)
    expect(await db.outbox.count()).toBe(0)
  })

  it('queues puts and deletes with one key per record', async () => {
    const db = makeDb(true)
    await db.bodyWeights.put({ date: '2026-12-01', kg: 57.4 })
    await db.bodyWeights.delete('2026-12-01')
    const day = (await db.weekPlan.toArray())[0]!
    await db.weekPlan.put(day)
    const entries = await db.outbox.orderBy('seq').toArray()
    expect(entries.map((e) => [e.key, e.op])).toEqual([
      ['bodyWeights~2026-12-01', 'put'],
      ['bodyWeights~2026-12-01', 'delete'],
      [outboxKey('weekPlan', day.day), 'put'],
    ])
    expect(outboxKey('weekPlan', 1)).toBe('weekPlan~#1')
  })

  it('queues a delete for every record removed by clear()', async () => {
    const db = makeDb(true)
    await db.bodyWeights.bulkPut([
      { date: '2026-12-01', kg: 57 },
      { date: '2026-12-02', kg: 57.2 },
    ])
    await db.outbox.clear()
    await db.bodyWeights.clear()
    const deletes = await db.outbox.toArray()
    expect(deletes.map((e) => e.pk).sort()).toEqual(['2026-12-01', '2026-12-02'])
    expect(deletes.every((e) => e.op === 'delete')).toBe(true)
  })

  it('ignores device-only tables and untracked databases', async () => {
    const tracked = makeDb(true)
    await tracked.meta.put({ key: 'x', value: 1 })
    expect(await tracked.outbox.count()).toBe(0)

    const plain = makeDb(false)
    await plain.bodyWeights.put({ date: '2026-12-01', kg: 57 })
    expect(await plain.outbox.count()).toBe(0)
  })

  it('a failed transaction leaves no change and nothing queued', async () => {
    const db = makeDb(true)
    await db.open()
    await expect(
      db.transaction('rw', db.bodyWeights, async () => {
        await db.bodyWeights.put({ date: '2026-12-01', kg: 57 })
        throw new Error('boom')
      }),
    ).rejects.toThrow('boom')
    expect(await db.bodyWeights.count()).toBe(0)
    expect(await db.outbox.count()).toBe(0)
  })

  it('moving all data into an account queues every record for upload', async () => {
    const source = makeDb(false)
    await source.bodyWeights.put({ date: '2026-12-01', kg: 57 })
    const data = await readAllData(source)

    const account = makeDb(true)
    await account.meta.put({ key: 'local.syncCursor', value: 42 })
    await replaceAllData(data, account)

    const keys = new Set((await account.outbox.toArray()).map((e) => e.key))
    expect(keys.has('bodyWeights~2026-12-01')).toBe(true)
    expect(keys.has(outboxKey('exercises', data.exercises[0]!.id))).toBe(true)
    // Device-only bookkeeping survives the replacement.
    expect((await account.meta.get('local.syncCursor'))?.value).toBe(42)
  })
})
