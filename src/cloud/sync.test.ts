import { afterEach, describe, expect, it, vi } from 'vitest'
import Dexie from 'dexie'
import { AppDB } from '../db/db'
import { FakeRemote } from '../test/fakeRemote'
import { syncOnce } from './sync'

/** A device: the app writes through `app` (tracked); sync works on `raw` (same database, untracked). */
interface Device {
  app: AppDB
  raw: AppDB
}
const toClose: AppDB[] = []
let n = 0
function device(): Device {
  const name = `sync-test-${++n}`
  const d = { app: new AppDB(name, { track: true }), raw: new AppDB(name) }
  toClose.push(d.app, d.raw)
  return d
}
const sync = (d: Device, remote: FakeRemote) => syncOnce(d.raw, remote)

afterEach(async () => {
  vi.useRealTimers()
  const names = new Set(toClose.map((db) => db.name))
  for (const db of toClose.splice(0)) db.close()
  for (const name of names) await Dexie.delete(name)
})

describe('cloud sync', () => {
  it('a change on one device reaches the other, without echoing back', async () => {
    const remote = new FakeRemote()
    const a = device()
    const b = device()
    await a.app.bodyWeights.put({ date: '2026-12-01', kg: 57.4 })

    expect(await sync(a, remote)).toEqual({ pulled: 0, pushed: 1 })
    expect(await a.app.outbox.count()).toBe(0)

    expect(await sync(b, remote)).toEqual({ pulled: 1, pushed: 0 })
    expect(await b.app.bodyWeights.get('2026-12-01')).toEqual({ date: '2026-12-01', kg: 57.4 })
    expect(await b.app.outbox.count()).toBe(0)
  })

  it('a delete reaches the other device', async () => {
    const remote = new FakeRemote()
    const a = device()
    const b = device()
    await a.app.bodyWeights.put({ date: '2026-12-01', kg: 57.4 })
    await sync(a, remote)
    await sync(b, remote)

    await a.app.bodyWeights.delete('2026-12-01')
    await sync(a, remote)
    await sync(b, remote)
    expect(await b.app.bodyWeights.count()).toBe(0)
  })

  it('several edits to one record are sent as one write with the latest value', async () => {
    const remote = new FakeRemote()
    const a = device()
    await a.app.bodyWeights.put({ date: '2026-12-01', kg: 57 })
    await a.app.bodyWeights.put({ date: '2026-12-01', kg: 57.6 })
    expect((await sync(a, remote)).pushed).toBe(1)
    expect(JSON.parse(remote.records.get('bodyWeights~2026-12-01')!.data!)).toEqual({ date: '2026-12-01', kg: 57.6 })
  })

  it('both devices end with the newest edit, whichever syncs first', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    for (const newerSyncsFirst of [false, true]) {
      const remote = new FakeRemote()
      const a = device()
      const b = device()
      vi.setSystemTime(10_000)
      await a.app.bodyWeights.put({ date: '2026-12-01', kg: 50 }) // older edit
      vi.setSystemTime(20_000)
      await b.app.bodyWeights.put({ date: '2026-12-01', kg: 60 }) // newer edit

      const order = newerSyncsFirst ? [b, a, b] : [a, b, a]
      for (const d of order) await sync(d, remote)

      expect((await a.app.bodyWeights.get('2026-12-01'))?.kg).toBe(60)
      expect((await b.app.bodyWeights.get('2026-12-01'))?.kg).toBe(60)
    }
  })

  it('never skips records that share the same server time across pages', async () => {
    const remote = new FakeRemote()
    const a = device()
    const b = device()
    const weights = (from: number, count: number) =>
      Array.from({ length: count }, (_, i) => ({ date: `d${String(from + i).padStart(4, '0')}`, kg: 57 }))
    await a.app.bodyWeights.bulkPut(weights(0, 10))
    await sync(a, remote) // one batch of 10
    await a.app.bodyWeights.bulkPut(weights(10, 400))
    await sync(a, remote) // one batch of 400, all with the same server time

    expect((await sync(b, remote)).pulled).toBe(410)
    expect(await b.app.bodyWeights.count()).toBe(410)
  })

  it('keeps the queue when the cloud cannot be reached', async () => {
    const remote = new FakeRemote()
    const a = device()
    await a.app.bodyWeights.put({ date: '2026-12-01', kg: 57 })
    remote.failPush = true
    await expect(sync(a, remote)).rejects.toThrow('offline')
    expect(await a.app.outbox.count()).toBe(1)

    remote.failPush = false
    await sync(a, remote)
    expect(await a.app.outbox.count()).toBe(0)
    expect(remote.records.size).toBe(1)
  })

  it('skips an unreadable cloud record instead of breaking the sync', async () => {
    const remote = new FakeRemote()
    remote.records.set('bodyWeights~x', { key: 'bodyWeights~x', table: 'bodyWeights', pk: 'x', data: '{oops', clientAt: 1, updatedAt: 5 })
    remote.records.set('nope~1', { key: 'nope~1', table: 'nope', pk: 1, data: '{}', clientAt: 1, updatedAt: 6 })
    const b = device()
    expect((await sync(b, remote)).pulled).toBe(0)
    expect(await b.app.bodyWeights.count()).toBe(0)
  })
})
