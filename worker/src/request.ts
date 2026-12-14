/* What the app may send: the recent conversation (text only) and a short summary of the person's plan. */

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatInput {
  messages: ChatMessage[]
  /** Plan summary made by the app (goal, weight, targets, workouts). No name or e-mail. */
  context: string
}

export const INPUT_LIMITS = {
  maxMessages: 20,
  userChars: 2000,
  assistantChars: 8000,
  contextChars: 3000,
} as const

export type ParseResult = { ok: true; input: ChatInput } | { ok: false; error: string }

export function parseChatInput(body: unknown): ParseResult {
  if (typeof body !== 'object' || body === null) return { ok: false, error: 'body must be an object' }
  const { messages, context = '' } = body as { messages?: unknown; context?: unknown }
  if (!Array.isArray(messages) || messages.length === 0) return { ok: false, error: 'messages missing' }
  if (messages.length > INPUT_LIMITS.maxMessages) return { ok: false, error: 'too many messages' }
  if (typeof context !== 'string' || context.length > INPUT_LIMITS.contextChars) return { ok: false, error: 'bad context' }

  const out: ChatMessage[] = []
  for (const [i, m] of messages.entries()) {
    if (typeof m !== 'object' || m === null) return { ok: false, error: `message ${i} is not an object` }
    const { role, content } = m as { role?: unknown; content?: unknown }
    // Turns alternate, starting and ending with the person.
    const expected = i % 2 === 0 ? 'user' : 'assistant'
    if (role !== expected) return { ok: false, error: `message ${i} should be ${expected}` }
    const max = role === 'user' ? INPUT_LIMITS.userChars : INPUT_LIMITS.assistantChars
    if (typeof content !== 'string' || content.trim() === '' || content.length > max) {
      return { ok: false, error: `message ${i} has bad content` }
    }
    out.push({ role: expected, content })
  }
  if (out[out.length - 1]?.role !== 'user') return { ok: false, error: 'last message must be from the user' }
  return { ok: true, input: { messages: out, context: context.trim() } }
}
