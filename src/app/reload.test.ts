import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../db/db'
import { onNewVersion, page, useUpdate } from './reload'

beforeEach(async () => {
  await db.delete()
  await db.open()
  useUpdate.setState({ waiting: false, offlineReady: false })
})
afterEach(() => vi.restoreAllMocks())

describe('onNewVersion', () => {
  it('reloads into a new version at once, outside a workout', async () => {
    const reload = vi.spyOn(page, 'reload').mockImplementation(() => {})
    await onNewVersion()
    expect(reload).toHaveBeenCalledOnce()
    expect(useUpdate.getState().waiting).toBe(false)
  })

  it('during a workout, waits (never reloads mid-set) and says so', async () => {
    const reload = vi.spyOn(page, 'reload').mockImplementation(() => {})
    await db.sessions.put({ id: 's1', status: 'inProgress', templateId: 'push', startedAt: 1 } as never)
    await onNewVersion()
    expect(reload).not.toHaveBeenCalled()
    expect(useUpdate.getState().waiting).toBe(true)
  })
})
