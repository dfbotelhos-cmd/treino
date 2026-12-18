import { db } from '../db'
import type { Settings } from '../../types/domain'

export async function updateSettings(patch: Partial<Omit<Settings, 'id'>>): Promise<void> {
  await db.settings.update('app', patch)
}
