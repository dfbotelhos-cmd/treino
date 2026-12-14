import { AuthError, verifyFirebaseToken, type KeyLookup } from './auth'
import { refundMessage, takeMessage, type CounterStore } from './limits'
import { buildRequest } from './prompt'
import { parseChatInput } from './request'

/** Worker settings (wrangler.toml) and secrets (wrangler secret put). */
export interface Env {
  ANTHROPIC_API_KEY?: string
  FIREBASE_PROJECT_ID: string
  /** Sites allowed to call the chat, separated by commas. */
  ALLOWED_ORIGINS: string
  MODEL: string
  DAILY_LIMIT: string
  LIMITS: CounterStore
}

/** The Claude stream, as far as this file needs it (the SDK's stream in production, a fake in tests). */
export interface ClaudeStream extends AsyncIterable<unknown> {
  finalMessage(): Promise<{ stop_reason: string | null }>
  abort?(): void
}

export type ErrorKind = 'busy' | 'unavailable'

export interface Deps {
  keys: KeyLookup
  now: () => number
  startStream: (params: ReturnType<typeof buildRequest>, apiKey: string) => ClaudeStream
  /** Overloaded or rate limited (try later) versus broken setup (key, credits). */
  errorKind: (error: unknown) => ErrorKind
}

/** One JSON object per line: the app shows the text as it arrives, even on a slow connection. */
export type StreamLine =
  | { t: 'meta'; remaining: number }
  | { t: 'text'; v: string }
  | { t: 'done'; cut: boolean }
  | { t: 'error'; code: ErrorKind | 'refusal' }

const MAX_BODY_BYTES = 64 * 1024

export async function handleRequest(request: Request, env: Env, deps: Deps): Promise<Response> {
  const url = new URL(request.url)
  const origin = request.headers.get('origin')
  const allowed = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
  const cors: Record<string, string> =
    origin && allowed.includes(origin) ? { 'access-control-allow-origin': origin, vary: 'Origin' } : {}

  if (request.method === 'GET' && url.pathname === '/') {
    // Open the Worker address in a browser to check the setup.
    const text = env.ANTHROPIC_API_KEY ? 'Assistente do Treino no ar.' : 'Assistente do Treino no ar, mas falta a chave da Anthropic.'
    return new Response(text, { headers: { 'content-type': 'text/plain; charset=utf-8' } })
  }
  if (url.pathname !== '/chat') return json({ error: 'not_found' }, 404, cors)
  if (!cors['access-control-allow-origin']) return json({ error: 'origin' }, 403, cors)
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...cors,
        'access-control-allow-methods': 'POST',
        'access-control-allow-headers': 'authorization, content-type',
        'access-control-max-age': '86400',
      },
    })
  }
  if (request.method !== 'POST') return json({ error: 'method' }, 405, cors)

  const token = /^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1]
  if (!token) return json({ error: 'auth' }, 401, cors)
  let uid: string
  try {
    const user = await verifyFirebaseToken(token, env.FIREBASE_PROJECT_ID, deps.keys, Math.floor(deps.now() / 1000))
    if (!user.emailVerified) return json({ error: 'unverified' }, 403, cors)
    uid = user.uid
  } catch (e) {
    if (e instanceof AuthError) return json({ error: 'auth' }, 401, cors)
    throw e
  }

  const raw = await request.text()
  if (raw.length > MAX_BODY_BYTES) return json({ error: 'invalid' }, 413, cors)
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return json({ error: 'invalid' }, 400, cors)
  }
  const parsed = parseChatInput(body)
  if (!parsed.ok) return json({ error: 'invalid', detail: parsed.error }, 400, cors)

  const apiKey = env.ANTHROPIC_API_KEY
  if (!apiKey) return json({ error: 'unavailable' }, 503, cors)

  const limit = Math.max(1, Number(env.DAILY_LIMIT) || 20)
  const now = deps.now()
  const allowance = await takeMessage(env.LIMITS, uid, limit, now)
  if (!allowance.allowed) return json({ error: 'limit', limit }, 429, cors)

  const stream = deps.startStream(buildRequest(parsed.input, env.MODEL), apiKey)
  const encoder = new TextEncoder()
  const body$ = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (line: StreamLine) => controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`))
      try {
        send({ t: 'meta', remaining: allowance.remaining })
        for await (const event of stream) {
          const text = textOf(event)
          if (text) send({ t: 'text', v: text })
        }
        const final = await stream.finalMessage()
        // A refusal after the whole fallback chain: whatever came before is not a real answer.
        send(final.stop_reason === 'refusal' ? { t: 'error', code: 'refusal' } : { t: 'done', cut: final.stop_reason === 'max_tokens' })
      } catch (e) {
        const kind = deps.errorKind(e)
        // Only the kind of failure is logged, never what the person wrote.
        console.error(`claude request failed: ${kind}`, (e as { status?: unknown }).status ?? '')
        await refundMessage(env.LIMITS, uid, now)
        try {
          send({ t: 'error', code: kind })
        } catch {
          // The app already closed the connection.
        }
      }
      try {
        controller.close()
      } catch {
        // already closed
      }
    },
    cancel() {
      stream.abort?.()
    },
  })
  return new Response(body$, {
    headers: { ...cors, 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' },
  })
}

/** Text pieces of the answer (thinking and other blocks are not shown). */
export function textOf(event: unknown): string | null {
  if (typeof event !== 'object' || event === null) return null
  const e = event as { type?: unknown; delta?: { type?: unknown; text?: unknown } }
  if (e.type !== 'content_block_delta' || e.delta?.type !== 'text_delta') return null
  return typeof e.delta.text === 'string' && e.delta.text !== '' ? e.delta.text : null
}

function json(data: unknown, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...headers, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}
