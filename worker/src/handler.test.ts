// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { handleRequest, textOf, type ClaudeStream, type Deps, type Env } from './handler'
import { dayKey } from './limits'
import { SYSTEM_PROMPT } from './prompt'
import { makeSigner, MemoryKV, NOW_SEC, PROJECT } from './test/token'

const ORIGIN = 'https://app.exemplo'
const NOW_MS = NOW_SEC * 1000

function fakeStream(texts: string[], stopReason: string | null = 'end_turn', fail?: unknown): ClaudeStream {
  return {
    async *[Symbol.asyncIterator]() {
      yield { type: 'message_start', message: {} }
      yield { type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: 'hmm' } }
      for (const text of texts) yield { type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text } }
      if (fail) throw fail
      yield { type: 'message_delta', delta: { stop_reason: stopReason } }
    },
    finalMessage: async () => ({ stop_reason: stopReason }),
    abort: vi.fn(),
  }
}

describe('handleRequest', async () => {
  const { keys, sign } = await makeSigner()

  function setup(stream: ClaudeStream = fakeStream(['Olá', '!']), envOverrides: Partial<Env> = {}) {
    const kv = new MemoryKV()
    const env: Env = {
      ANTHROPIC_API_KEY: 'test-key',
      FIREBASE_PROJECT_ID: PROJECT,
      ALLOWED_ORIGINS: `${ORIGIN}, http://localhost:5173`,
      MODEL: 'claude-opus-5-5',
      DAILY_LIMIT: '2',
      LIMITS: kv,
      ...envOverrides,
    }
    const startStream = vi.fn<Deps['startStream']>(() => stream)
    const deps: Deps = { keys, now: () => NOW_MS, startStream, errorKind: () => 'busy' }
    const call = async (init: { token?: string | null; body?: unknown; origin?: string; method?: string } = {}) => {
      const token = init.token === undefined ? await sign() : init.token
      const headers: Record<string, string> = { origin: init.origin ?? ORIGIN, 'content-type': 'application/json' }
      if (token) headers.authorization = `Bearer ${token}`
      const method = init.method ?? 'POST'
      const body = method === 'POST' ? JSON.stringify(init.body ?? { messages: [{ role: 'user', content: 'Oi' }], context: 'Meta: ganhar massa' }) : undefined
      return handleRequest(new Request('https://worker.exemplo/chat', { method, headers, body }), env, deps)
    }
    return { env, kv, deps, startStream, call }
  }

  const lines = async (res: Response) =>
    (await res.text())
      .trim()
      .split('\n')
      .map((l) => JSON.parse(l) as unknown)

  it('streams the answer to a signed-in account, line by line', async () => {
    const { call, startStream } = setup()
    const res = await call()
    expect(res.status).toBe(200)
    expect(res.headers.get('access-control-allow-origin')).toBe(ORIGIN)
    expect(await lines(res)).toEqual([
      { t: 'meta', remaining: 1 },
      { t: 'text', v: 'Olá' },
      { t: 'text', v: '!' },
      { t: 'done', cut: false },
    ])
    const [params, apiKey] = startStream.mock.calls[0]!
    expect(apiKey).toBe('test-key')
    expect(params).toMatchObject({
      model: 'claude-opus-5-5',
      fallbacks: 'default',
      betas: ['server-side-fallback-2026-07-01'],
      output_config: { effort: 'low' },
      messages: [{ role: 'user', content: 'Oi' }],
    })
    // Fixed instructions first (cached), the person's plan after them.
    expect(params.system).toEqual([
      { type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } },
      { type: 'text', text: 'Dados do plano desta pessoa, vindos do app:\nMeta: ganhar massa' },
    ])
  })

  it('answers the browser check (CORS) only for the app sites', async () => {
    const { call } = setup()
    const ok = await call({ method: 'OPTIONS', token: null })
    expect(ok.status).toBe(204)
    expect(ok.headers.get('access-control-allow-headers')).toContain('authorization')
    expect((await call({ origin: 'https://outro.site' })).status).toBe(403)
  })

  it('refuses without a valid login, or before the e-mail is confirmed', async () => {
    const { call, startStream } = setup()
    expect((await call({ token: null })).status).toBe(401)
    expect((await call({ token: 'falso.token.aqui' })).status).toBe(401)
    const unverified = await call({ token: await sign({ email_verified: false }) })
    expect(unverified.status).toBe(403)
    expect(await unverified.json()).toEqual({ error: 'unverified' })
    expect(startStream).not.toHaveBeenCalled()
  })

  it('refuses a bad conversation without counting it', async () => {
    const { call, kv } = setup()
    expect((await call({ body: { messages: [{ role: 'assistant', content: 'oi' }] } })).status).toBe(400)
    expect(kv.data.size).toBe(0)
  })

  it('stops at the daily limit', async () => {
    const { call, startStream } = setup()
    await (await call()).text()
    await (await call()).text()
    const third = await call()
    expect(third.status).toBe(429)
    expect(await third.json()).toEqual({ error: 'limit', limit: 2 })
    expect(startStream).toHaveBeenCalledTimes(2)
  })

  it('reports a refusal and gives the message back when Claude fails', async () => {
    const refused = setup(fakeStream(['Parte'], 'refusal'))
    expect((await lines(await refused.call())).at(-1)).toEqual({ t: 'error', code: 'refusal' })

    const failing = setup(fakeStream(['Par'], null, new Error('overloaded')))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect((await lines(await failing.call())).at(-1)).toEqual({ t: 'error', code: 'busy' })
    expect(failing.kv.data.get(`count:user-1:${dayKey(NOW_MS)}`)).toBe('0')
  })

  it('says when the Anthropic key is missing', async () => {
    const { call } = setup(undefined, { ANTHROPIC_API_KEY: undefined })
    expect((await call()).status).toBe(503)
    const page = await handleRequest(new Request('https://worker.exemplo/'), setup(undefined, { ANTHROPIC_API_KEY: '' }).env, {} as Deps)
    expect(await page.text()).toContain('falta a chave')
  })
})

describe('textOf', () => {
  it('keeps only answer text', () => {
    expect(textOf({ type: 'content_block_delta', delta: { type: 'text_delta', text: 'a' } })).toBe('a')
    expect(textOf({ type: 'content_block_delta', delta: { type: 'thinking_delta', thinking: 'a' } })).toBeNull()
    expect(textOf({ type: 'message_delta', delta: { stop_reason: 'end_turn' } })).toBeNull()
    expect(textOf(null)).toBeNull()
  })
})
