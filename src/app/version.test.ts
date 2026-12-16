import { describe, expect, it } from 'vitest'
import { takeUpdateNotice } from './version'

const memory = (start: Record<string, string> = {}) => {
  const data = new Map(Object.entries(start))
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }
}

describe('takeUpdateNotice', () => {
  it('says so once after an update', () => {
    const storage = memory({ 'treino.appVersion': '15/12/2026 · aaaaaaa' })
    expect(takeUpdateNotice(storage, '16/12/2026 · bbbbbbb', true)).toBe(true)
    expect(takeUpdateNotice(storage, '16/12/2026 · bbbbbbb', true)).toBe(false)
  })

  it('counts a phone already running the app without a record as updated, a first install as not', () => {
    expect(takeUpdateNotice(memory(), 'v2', true)).toBe(true)
    expect(takeUpdateNotice(memory(), 'v2', false)).toBe(false)
  })

  it('stays quiet when storage is blocked', () => {
    const blocked = { getItem: () => { throw new Error('blocked') }, setItem: () => {} }
    expect(takeUpdateNotice(blocked, 'v2', true)).toBe(false)
  })
})
