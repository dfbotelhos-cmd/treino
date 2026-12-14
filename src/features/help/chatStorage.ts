import type { ChatTurn } from '../../lib/chat'

/* The help conversation stays only on this phone (never in the cloud), one per account. */

const key = (uid: string) => `treino.chat.${uid}`

export function readChat(uid: string): ChatTurn[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key(uid)) ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (t): t is ChatTurn =>
        typeof t === 'object' && t !== null && (t.role === 'user' || t.role === 'assistant') && typeof t.content === 'string',
    )
  } catch {
    return []
  }
}

export function writeChat(uid: string, turns: readonly ChatTurn[]): void {
  try {
    localStorage.setItem(key(uid), JSON.stringify(turns))
  } catch {
    // Private mode or full storage: the conversation just isn't kept.
  }
}

export function clearChat(uid: string): void {
  try {
    localStorage.removeItem(key(uid))
  } catch {
    // ignore
  }
}
