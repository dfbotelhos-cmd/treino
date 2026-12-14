import { afterEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Dexie from 'dexie'
import { AppDB, DB_NAME, accountDbName, db } from '../../db/db'
import { resetAccountFlowForTests, startAccountFlow, useAccount } from '../../cloud/accountFlow'
import { CONSENT_VERSION } from '../../cloud/consent'
import type { CloudApi } from '../../cloud/cloud'
import { mockCloud } from '../../test/mockCloud'
import { AppGate } from './AppGate'

const start = (api: CloudApi | Promise<never>) =>
  startAccountFlow({ enabled: true, loader: () => (api instanceof Promise ? api : Promise.resolve(api)) })
const nav = () => screen.findByRole('navigation', { name: 'Navegação principal' }, { timeout: 3000 })

async function acceptPrivacy() {
  const user = userEvent.setup()
  expect(await screen.findByRole('heading', { name: 'Seus dados' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled()
  for (const box of screen.getAllByRole('checkbox')) await user.click(box)
  await user.click(screen.getByRole('button', { name: 'Continuar' }))
}

/** Right after consent come the first questions; these tests keep the current workouts and diet. */
async function skipQuestions() {
  await userEvent.click(await screen.findByRole('button', { name: 'Pular — manter o treino e a dieta atuais' }))
}

afterEach(async () => {
  resetAccountFlowForTests()
  window.location.hash = '#/'
  for (const name of await Dexie.getDatabaseNames()) await Dexie.delete(name)
})

describe('accounts', () => {
  it('signs up with e-mail, asks for consent once, and later opens straight in (even offline)', async () => {
    const user = userEvent.setup()
    const { api } = mockCloud()
    const view = render(<AppGate />)
    await start(api)

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Criar conta' }))
    await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com')
    await user.type(screen.getByLabelText(/Crie uma senha/), 'certa')
    await user.click(screen.getAllByRole('button', { name: 'Criar conta' }).at(-1)!)

    await acceptPrivacy()
    expect(await screen.findByRole('heading', { name: 'Vamos montar seu plano' })).toBeInTheDocument()
    await skipQuestions()
    await nav()
    const profile = await db.profile.get('me')
    expect(profile?.consentVersion).toBe(CONSENT_VERSION)
    expect(profile?.onboarding?.status).toBe('skipped')
    expect((await db.outbox.toArray()).some((e) => e.key === 'profile~me')).toBe(true)

    // Close and reopen the app with no internet: Firebase never answers, the app opens anyway.
    view.unmount()
    resetAccountFlowForTests({ keepDevice: true })
    render(<AppGate />)
    void start(new Promise<never>(() => {}))
    await nav()
    expect(useAccount.getState()).toMatchObject({ uid: 'u-ana@exemplo.com', screen: { kind: 'ready' } })
    expect(screen.queryByRole('heading', { name: 'Entrar' })).not.toBeInTheDocument()
  })

  it('explains a wrong password in Portuguese', async () => {
    const user = userEvent.setup()
    const { api } = mockCloud()
    render(<AppGate />)
    await start(api)
    await user.type(await screen.findByLabelText('E-mail'), 'ana@exemplo.com')
    await user.type(screen.getByLabelText('Senha'), 'errada')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.')
  })

  it('offers the data saved before login and moves it into the account', async () => {
    const user = userEvent.setup()
    const legacy = new AppDB(DB_NAME)
    await legacy.bodyWeights.bulkPut([
      { date: '2026-12-01', kg: 57 },
      { date: '2026-12-08', kg: 57.5 },
    ])
    legacy.close()
    const { api } = mockCloud()
    render(<AppGate />)
    await start(api)

    await user.click(await screen.findByRole('button', { name: /Entrar com Google/ }))
    expect(await screen.findByText('2 pesagens')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Levar para minha conta' }))
    await acceptPrivacy()
    await skipQuestions()
    await nav()
    expect(await db.bodyWeights.count()).toBe(2)
    expect((await db.outbox.toArray()).filter((e) => e.table === 'bodyWeights')).toHaveLength(2)
  })

  it("a new device gets the account's data, consent and first answers from the cloud", async () => {
    const user = userEvent.setup()
    const { api, remoteOf } = mockCloud()
    const remote = remoteOf('u-ana@exemplo.com')
    await remote.push([
      { key: 'profile~me', table: 'profile', pk: 'me', data: JSON.stringify({ id: 'me', consentAt: 1, consentVersion: CONSENT_VERSION, onboarding: { status: 'done', at: 1 } }), clientAt: 1 },
      { key: 'bodyWeights~2026-12-01', table: 'bodyWeights', pk: '2026-12-01', data: JSON.stringify({ date: '2026-12-01', kg: 58 }), clientAt: 1 },
    ])
    render(<AppGate />)
    await start(api)
    await user.type(await screen.findByLabelText('E-mail'), 'ana@exemplo.com')
    await user.type(screen.getByLabelText('Senha'), 'certa')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    await nav()
    expect(screen.queryByRole('heading', { name: 'Seus dados' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Vamos montar seu plano' })).not.toBeInTheDocument()
    expect((await db.bodyWeights.get('2026-12-01'))?.kg).toBe(58)
  })

  it('asks again when the privacy text changed, saying what changed', async () => {
    const user = userEvent.setup()
    const { api, remoteOf } = mockCloud()
    await remoteOf('u-ana@exemplo.com').push([
      { key: 'profile~me', table: 'profile', pk: 'me', data: JSON.stringify({ id: 'me', consentAt: 1, consentVersion: 1, onboarding: { status: 'done', at: 1 } }), clientAt: 1 },
    ])
    render(<AppGate />)
    await start(api)
    await user.type(await screen.findByLabelText('E-mail'), 'ana@exemplo.com')
    await user.type(screen.getByLabelText('Senha'), 'certa')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText(/agora há um chat de ajuda com IA/, {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('Assistente com IA')).toBeInTheDocument()
    await acceptPrivacy()
    await nav()
    expect((await db.profile.get('me'))?.consentVersion).toBe(CONSENT_VERSION)
  })

  it('signs out, and deletes the account with everything in the cloud and on the device', async () => {
    const user = userEvent.setup()
    const ana = { uid: 'u-ana@exemplo.com', email: 'ana@exemplo.com', providers: ['password'], emailVerified: false }
    const { api, remoteOf } = mockCloud(ana)
    render(<AppGate />)
    await start(api)
    await acceptPrivacy()
    await skipQuestions()
    await user.click(await screen.findByRole('link', { name: /Ajustes/ }))
    expect(await screen.findByText('ana@exemplo.com')).toBeInTheDocument()

    // Sign out → login screen; sign back in → straight to the app (consent given, questions skipped).
    await user.click(screen.getByRole('button', { name: 'Sair' }))
    await user.type(await screen.findByLabelText('E-mail'), 'ana@exemplo.com')
    await user.type(screen.getByLabelText('Senha'), 'certa')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))
    await user.click(await screen.findByRole('link', { name: /Ajustes/ }, { timeout: 3000 }))

    await user.click(await screen.findByRole('button', { name: 'Apagar conta…' }))
    const dialog = screen.getByRole('alertdialog', { name: 'Apagar sua conta?' })
    expect(dialog).toHaveTextContent('Não dá para desfazer')
    await user.type(screen.getByLabelText('Digite sua senha para confirmar'), 'errada')
    await user.click(screen.getByRole('button', { name: 'Apagar para sempre' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.')

    await user.clear(screen.getByLabelText('Digite sua senha para confirmar'))
    await user.type(screen.getByLabelText('Digite sua senha para confirmar'), 'certa')
    await user.click(screen.getByRole('button', { name: 'Apagar para sempre' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Sua conta e todos os seus dados foram apagados.')
    expect(remoteOf('u-ana@exemplo.com').records.size).toBe(0)
    await waitFor(async () => expect(await Dexie.exists(accountDbName('u-ana@exemplo.com'))).toBe(false))
  })
})
