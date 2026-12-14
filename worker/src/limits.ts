/*
 * Messages per account per day, counted in Cloudflare KV. KV is not transactional: two messages sent
 * at the same instant may count as one. That is fine for a fair-use limit; the hard cost cap is the
 * monthly spend limit set in the Anthropic console.
 */

/** The part of Cloudflare KV used here (a fake in tests). */
export interface CounterStore {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
}

/** Counters disappear by themselves after two days. */
const COUNTER_TTL_SEC = 2 * 24 * 60 * 60
/** Brasília time is UTC−3 all year (no daylight saving since 2019): the day turns at midnight there. */
const BRASILIA_OFFSET_MS = 3 * 60 * 60 * 1000

export function dayKey(nowMs: number): string {
  return new Date(nowMs - BRASILIA_OFFSET_MS).toISOString().slice(0, 10)
}

const counterKey = (uid: string, nowMs: number) => `count:${uid}:${dayKey(nowMs)}`

export interface Allowance {
  allowed: boolean
  /** Messages left today, after this one. */
  remaining: number
}

/** Counts one message if the account still has some left today. */
export async function takeMessage(store: CounterStore, uid: string, limit: number, nowMs: number): Promise<Allowance> {
  const key = counterKey(uid, nowMs)
  const used = Number((await store.get(key)) ?? 0) || 0
  if (used >= limit) return { allowed: false, remaining: 0 }
  await store.put(key, String(used + 1), { expirationTtl: COUNTER_TTL_SEC })
  return { allowed: true, remaining: limit - used - 1 }
}

/** The message failed on our side (Claude unavailable): it does not count. */
export async function refundMessage(store: CounterStore, uid: string, nowMs: number): Promise<void> {
  const key = counterKey(uid, nowMs)
  const used = Number((await store.get(key)) ?? 0) || 0
  if (used > 0) await store.put(key, String(used - 1), { expirationTtl: COUNTER_TTL_SEC })
}
