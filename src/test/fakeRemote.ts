import type { OutgoingRecord, PullCursor, RemoteRecord, RemoteStore } from '../cloud/sync'

/** In-memory stand-in for the cloud: like Firestore, every record of one push gets the same server time. */
export class FakeRemote implements RemoteStore {
  records = new Map<string, RemoteRecord>()
  private clock = 1_000_000
  failPush = false

  push(records: OutgoingRecord[]): Promise<void> {
    if (this.failPush) return Promise.reject(new Error('offline'))
    const updatedAt = (this.clock += 1000)
    for (const r of records) this.records.set(r.key, { ...r, updatedAt })
    return Promise.resolve()
  }

  pull(after: PullCursor | null, max: number): Promise<RemoteRecord[]> {
    const sorted = [...this.records.values()].sort((a, b) => a.updatedAt - b.updatedAt || cmp(a.key, b.key))
    const newer = after
      ? sorted.filter((r) => r.updatedAt > after.at || (r.updatedAt === after.at && cmp(r.key, after.key) > 0))
      : sorted
    return Promise.resolve(newer.slice(0, max))
  }

  deleteAll(): Promise<void> {
    this.records.clear()
    return Promise.resolve()
  }
}

const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
