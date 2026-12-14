import { db } from '../db'

/** The tour was seen to the end or skipped: saved in the profile, so other devices don't show it again. */
export async function saveTour(status: 'done' | 'skipped', now = Date.now()): Promise<void> {
  await db.transaction('rw', db.profile, async () => {
    const current = (await db.profile.get('me')) ?? { id: 'me' as const }
    await db.profile.put({ ...current, tour: { status, at: now } })
  })
}
