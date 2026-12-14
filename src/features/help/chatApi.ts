import { splitLines, type ChatErrorCode, type ChatTurn } from '../../lib/chat'

export type ChatOutcome = { ok: true; cut: boolean } | { ok: false; code: ChatErrorCode | 'stopped'; limit?: number }

interface SendOptions {
  url: string
  token: string
  messages: ChatTurn[]
  context: string
  signal?: AbortSignal
  onText: (text: string) => void
  onRemaining?: (remaining: number) => void
  fetchFn?: typeof fetch
}

/** Sends the conversation to the help server and passes the answer on as it arrives. */
export async function sendChat(opts: SendOptions): Promise<ChatOutcome> {
  const { fetchFn = fetch } = opts
  let res: Response
  try {
    res = await fetchFn(`${opts.url.replace(/\/$/, '')}/chat`, {
      method: 'POST',
      headers: { authorization: `Bearer ${opts.token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ messages: opts.messages, context: opts.context }),
      signal: opts.signal,
    })
  } catch {
    return opts.signal?.aborted ? { ok: false, code: 'stopped' } : { ok: false, code: 'network' }
  }
  if (!res.ok || !res.body) return failure(res)

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const { lines, rest } = splitLines(buffer)
      buffer = rest
      for (const line of lines) {
        if (line.t === 'meta') opts.onRemaining?.(line.remaining)
        else if (line.t === 'text') opts.onText(line.v)
        else if (line.t === 'done') return { ok: true, cut: line.cut }
        else if (line.t === 'error') return { ok: false, code: line.code }
      }
    }
  } catch {
    return opts.signal?.aborted ? { ok: false, code: 'stopped' } : { ok: false, code: 'network' }
  }
  // The stream ended without saying so: the connection dropped halfway.
  return { ok: false, code: 'network' }
}

async function failure(res: Response): Promise<ChatOutcome> {
  let body: { error?: string; limit?: number } = {}
  try {
    body = (await res.json()) as typeof body
  } catch {
    // not JSON
  }
  if (res.status === 429 && body.error === 'limit') return { ok: false, code: 'limit', limit: body.limit }
  if (res.status === 403 && body.error === 'unverified') return { ok: false, code: 'unverified' }
  if (res.status === 401) return { ok: false, code: 'auth' }
  if (res.status === 400 || res.status === 413) return { ok: false, code: 'invalid' }
  if (res.status === 429 || res.status >= 500) return { ok: false, code: res.status === 503 ? 'unavailable' : 'busy' }
  return { ok: false, code: 'unavailable' }
}
