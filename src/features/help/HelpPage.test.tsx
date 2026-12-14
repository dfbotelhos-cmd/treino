import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import Dexie from 'dexie'
import { resetAccountFlowForTests, startAccountFlow, useAccount } from '../../cloud/accountFlow'
import type { CloudUser } from '../../cloud/cloud'
import { mockCloud } from '../../test/mockCloud'
import HelpPage from './HelpPage'

vi.mock('../../cloud/config', async (original) => ({
  ...(await original<typeof import('../../cloud/config')>()),
  assistantUrl: 'https://assistente.exemplo',
}))

const google: CloudUser = { uid: 'g-1', email: 'g@exemplo.com', providers: ['google.com'], emailVerified: true }
const byEmail: CloudUser = { uid: 'u-ana', email: 'ana@exemplo.com', providers: ['password'], emailVerified: false }

/** A server answer as the Worker sends it: one JSON object per line, in pieces. */
function streamed(lines: object[]): Response {
  const text = lines.map((l) => `${JSON.stringify(l)}\n`).join('')
  const encoder = new TextEncoder()
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const middle = Math.floor(text.length / 2)
      controller.enqueue(encoder.encode(text.slice(0, middle)))
      controller.enqueue(encoder.encode(text.slice(middle)))
      controller.close()
    },
  })
  return new Response(body, { headers: { 'content-type': 'application/x-ndjson' } })
}

async function open(user: CloudUser) {
  const cloud = mockCloud(user)
  await startAccountFlow({ enabled: true, loader: () => Promise.resolve(cloud.api) })
  await waitFor(() => expect(useAccount.getState().user?.uid).toBe(user.uid))
  const router = createMemoryRouter([{ path: '/ajuda', Component: HelpPage }], { initialEntries: ['/ajuda'] })
  render(<RouterProvider router={router} />)
  return cloud.api
}

beforeEach(() => localStorage.clear())
afterEach(async () => {
  vi.unstubAllGlobals()
  resetAccountFlowForTests()
  for (const name of await Dexie.getDatabaseNames()) await Dexie.delete(name)
})

describe('help chat', () => {
  it('sends the question with the login and the plan summary, and shows the answer as it arrives', async () => {
    const fetchMock = vi.fn(async () =>
      streamed([
        { t: 'meta', remaining: 19 },
        { t: 'text', v: 'Uma semana ' },
        { t: 'text', v: 'mais leve.' },
        { t: 'done', cut: false },
      ]),
    )
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    await open(google)

    await user.click(await screen.findByRole('button', { name: 'O que é deload?' }))
    expect(await screen.findByText('Uma semana mais leve.')).toBeInTheDocument()
    expect(screen.getByText(/Restam 19 mensagens hoje/)).toBeInTheDocument()

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://assistente.exemplo/chat')
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer token-de-teste')
    const body = JSON.parse(init.body as string) as { messages: unknown; context: string }
    expect(body.messages).toEqual([{ role: 'user', content: 'O que é deload?' }])
    expect(body.context).toContain('Hoje:')
    expect(body.context).not.toContain('g@exemplo.com')

    // The conversation stays on this phone, and a follow-up carries it along.
    expect(JSON.parse(localStorage.getItem('treino.chat.g-1') ?? '[]')).toHaveLength(2)
    fetchMock.mockResolvedValueOnce(streamed([{ t: 'meta', remaining: 18 }, { t: 'text', v: 'Seis.' }, { t: 'done', cut: false }]))
    await user.type(screen.getByRole('textbox', { name: 'Sua pergunta' }), 'De quantas em quantas semanas?')
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
    expect(await screen.findByText('Seis.')).toBeInTheDocument()
    const second = JSON.parse((fetchMock.mock.calls[1] as unknown as [string, RequestInit])[1].body as string)
    expect(second.messages).toHaveLength(3)

    await user.click(screen.getByRole('button', { name: 'Nova conversa' }))
    expect(screen.queryByText('Seis.')).not.toBeInTheDocument()
    expect(localStorage.getItem('treino.chat.g-1')).toBeNull()
  })

  it('explains the daily limit and a dropped connection', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'limit', limit: 20 }), { status: 429 }))
      .mockResolvedValueOnce(streamed([{ t: 'meta', remaining: 3 }, { t: 'text', v: 'Começo da resp' }]))
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    await open(google)

    await user.click(await screen.findByRole('button', { name: 'O que é deload?' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Você já usou as 20 mensagens de hoje.')
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).not.toBeInTheDocument()

    await user.type(screen.getByRole('textbox', { name: 'Sua pergunta' }), 'Outra')
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('A conexão caiu')
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
    // Half an answer is not saved as if it were complete.
    expect(localStorage.getItem('treino.chat.g-1')).toBeNull()
  })

  it('asks e-mail accounts to confirm the address first', async () => {
    const user = userEvent.setup()
    const api = await open(byEmail)

    expect(await screen.findByText('Confirme seu e-mail para usar o chat')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Enviar link' }))
    expect(api.sendVerificationEmail).toHaveBeenCalled()
    expect(await screen.findByText(/Link enviado/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Já confirmei' }))
    expect(await screen.findByText(/Ainda não aparece confirmado/)).toBeInTheDocument()

    api.reloadUser = vi.fn(async () => ({ ...byEmail, emailVerified: true }))
    await user.click(screen.getByRole('button', { name: 'Já confirmei' }))
    expect(await screen.findByRole('button', { name: 'O que é deload?' })).toBeInTheDocument()
  })
})
