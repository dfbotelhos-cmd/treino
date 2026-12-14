// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { dayKey, refundMessage, takeMessage } from './limits'
import { MemoryKV } from './test/token'

describe('daily limit', () => {
  it('turns the day at midnight in Brasília', () => {
    expect(dayKey(Date.parse('2026-12-15T02:59:00Z'))).toBe('2026-12-14')
    expect(dayKey(Date.parse('2026-12-15T03:00:00Z'))).toBe('2026-12-15')
  })

  it('counts per account and per day, and gives back failed messages', async () => {
    const kv = new MemoryKV()
    const now = Date.parse('2026-12-14T12:00:00Z')
    expect(await takeMessage(kv, 'a', 2, now)).toEqual({ allowed: true, remaining: 1 })
    expect(await takeMessage(kv, 'a', 2, now)).toEqual({ allowed: true, remaining: 0 })
    expect(await takeMessage(kv, 'a', 2, now)).toEqual({ allowed: false, remaining: 0 })
    expect((await takeMessage(kv, 'b', 2, now)).allowed).toBe(true)
    expect((await takeMessage(kv, 'a', 2, now + 24 * 3600_000)).allowed).toBe(true)
    await refundMessage(kv, 'a', now)
    expect(await takeMessage(kv, 'a', 2, now)).toEqual({ allowed: true, remaining: 0 })
  })
})
