import type { AppDB } from '../db/db'

/**
 * Version of the privacy text. Raise it when the text changes in a way people must agree to again.
 * 2 (Phase 9): the help chat sends questions and a plan summary to the AI (Anthropic), through Cloudflare.
 */
export const CONSENT_VERSION = 2

export async function hasConsent(db: AppDB): Promise<boolean> {
  const profile = await db.profile.get('me')
  return (profile?.consentVersion ?? 0) >= CONSENT_VERSION
}

/** Saved in the profile, which goes to the cloud: agreeing once is enough for every device. */
export async function giveConsent(db: AppDB, now = Date.now()): Promise<void> {
  await db.transaction('rw', db.profile, async () => {
    const current = await db.profile.get('me')
    await db.profile.put({ ...current, id: 'me', consentAt: now, consentVersion: CONSENT_VERSION })
  })
}
