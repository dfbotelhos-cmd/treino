import type { Draft } from './questions'

/* Answers in progress, kept on this device only, so closing the app mid-way doesn't lose them. */

const PREFIX = 'treino.onboardingDraft.'

export const draftKey = (uid: string | null) => PREFIX + (uid ?? 'local')

export function readDraft(key: string): Draft | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as Draft) : null
  } catch {
    return null
  }
}

export function writeDraft(key: string, draft: Draft): void {
  try {
    localStorage.setItem(key, JSON.stringify(draft))
  } catch {
    // Private mode or full storage: the answers just aren't kept if the app closes.
  }
}

export function clearDraft(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // ignore
  }
}
