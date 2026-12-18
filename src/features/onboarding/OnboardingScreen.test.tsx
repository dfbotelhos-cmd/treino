import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { db } from '../../db/db'
import { useAccount } from '../../cloud/accountFlow'
import { toIsoDate } from '../../lib/dates'
import { sampleAnswers } from '../../test/answers'
import { addSampleWorkout } from '../../test/sampleWorkout'
import { AppGate } from '../auth/AppGate'

const nav = () => screen.findByRole('navigation', { name: 'Navegação principal' }, { timeout: 3000 })

async function typeNumber(user: UserEvent, value: string) {
  const input = await screen.findByRole('textbox', { name: /Resposta em/ })
  await user.clear(input)
  await user.type(input, value)
  await user.click(screen.getByRole('button', { name: 'Enviar' }))
}
const click = (user: UserEvent, name: string | RegExp) => async () => user.click(await screen.findByRole('button', { name }))

beforeEach(async () => {
  localStorage.clear()
  await db.delete()
  await db.open()
  useAccount.setState({ screen: { kind: 'onboarding' }, uid: null })
})
afterEach(() => {
  window.location.hash = '#/'
})

describe('first questions bot', () => {
  it('asks, checks the answers, shows a summary and saves it; Hoje then offers to build the workout', async () => {
    const user = userEvent.setup()
    render(<AppGate />)
    await click(user, 'Começar')()
    await typeNumber(user, '16')
    await typeNumber(user, '57')
    await click(user, 'Ganhar massa muscular')()

    // A target below today's weight makes no sense when gaining.
    await typeNumber(user, '55')
    expect(await screen.findByRole('alert')).toHaveTextContent('precisa ser maior que o peso de hoje (57 kg)')
    await typeNumber(user, '64')

    await click(user, '6 meses a 2 anos')()
    for (const day of ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']) await click(user, day)()
    await click(user, 'Continuar (6 dias)')()

    expect(await screen.findByRole('heading', { name: 'Seu peso' })).toBeInTheDocument()
    expect(screen.getByText(/De 57 kg para 64 kg/)).toBeInTheDocument()
    expect(screen.getByText(/6 dias por semana: Seg, Ter, Qua, Qui, Sex, Sáb/)).toBeInTheDocument()

    // Change one answer: straight back to the summary.
    await click(user, 'Mudar respostas')()
    await click(user, 'Mudar resposta: 57 kg')()
    await typeNumber(user, '58')
    expect(await screen.findByText(/De 58 kg para 64 kg/)).toBeInTheDocument()
    await click(user, 'Salvar e montar meu treino')()

    await nav()
    expect(await screen.findByRole('link', { name: 'Montar meu treino' })).toBeInTheDocument()
    expect(await db.templates.count()).toBe(0) // nothing ready-made: the person builds it
    expect((await db.bodyWeights.get(toIsoDate(new Date())))?.kg).toBe(58)
    expect((await db.profile.get('me'))?.onboarding?.status).toBe('done')
    expect((await db.profile.get('me'))?.answers).toMatchObject({ age: 16, weightKg: 58, targetKg: 64, days: [1, 2, 3, 4, 5, 6] })
    expect(localStorage.getItem('treino.onboardingDraft.local')).toBeNull()
  }, 15_000)

  it('keeps the answers if the app closes mid-way, and "Voltar" goes to the previous question', async () => {
    const user = userEvent.setup()
    const view = render(<AppGate />)
    await click(user, 'Começar')()
    await typeNumber(user, '30')
    await typeNumber(user, '70')
    view.unmount()

    render(<AppGate />)
    expect(await screen.findByText('Qual é o seu objetivo principal?')).toBeInTheDocument()
    expect(screen.getByText('3 de 6')).toBeInTheDocument()
    await click(user, 'Voltar')()
    expect(await screen.findByText('Qual é o seu peso hoje?')).toBeInTheDocument()
  })

  it('skipping saves nothing and opens the app', async () => {
    const user = userEvent.setup()
    render(<AppGate />)
    await click(user, 'Pular por agora')()
    await nav()
    expect(await db.templates.count()).toBe(0)
    await waitFor(async () => expect((await db.profile.get('me'))?.onboarding?.status).toBe('skipped'))
  })

  it('"Refazer perguntas" in Ajustes can be cancelled', async () => {
    const user = userEvent.setup()
    useAccount.setState({ screen: { kind: 'local' } })
    await db.profile.put({ id: 'me', onboarding: { status: 'skipped', at: 1 } })
    window.location.hash = '#/ajustes'
    render(<AppGate />)
    await user.click(await screen.findByRole('link', { name: 'Refazer perguntas' }))
    expect(await screen.findByRole('heading', { name: 'Refazer perguntas' })).toBeInTheDocument()
    await click(user, 'Cancelar — manter como está')()
    expect(await screen.findByRole('heading', { name: 'Ajustes' })).toBeInTheDocument()
    expect(within(document.body).queryByText('Refazer perguntas', { selector: 'h1' })).not.toBeInTheDocument()
  })

  it('"Refazer perguntas" starts at question 1 with the saved answers marked; saving keeps the fichas', async () => {
    const user = userEvent.setup()
    useAccount.setState({ screen: { kind: 'local' } })
    await addSampleWorkout(db)
    const before = await db.templates.toArray()
    await db.profile.put({ id: 'me', onboarding: { status: 'done', at: 1 }, answers: sampleAnswers({ experience: 'beginner' }) })
    window.location.hash = '#/perguntas'
    render(<AppGate />)

    expect(await screen.findByText('Primeiro: quantos anos você tem?')).toBeInTheDocument()
    expect(screen.getByText('1 de 6')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /Resposta em/ })).toHaveValue('25')
    await click(user, 'Enviar')()
    await click(user, 'Enviar')() // weight, already filled in
    expect(await screen.findByRole('button', { name: /Ganhar massa muscular/ })).toHaveAttribute('aria-pressed', 'true')
    await click(user, /Ganhar massa muscular/)()
    await click(user, 'Enviar')() // target
    expect(await screen.findByRole('button', { name: /Menos de 6 meses/ })).toHaveAttribute('aria-pressed', 'true')
    await click(user, '6 meses a 2 anos')()
    await click(user, 'Continuar (5 dias)')()

    expect(await screen.findByText(/Suas fichas não mudam/)).toBeInTheDocument()
    await click(user, 'Salvar respostas')()
    await nav()
    await waitFor(async () => expect((await db.profile.get('me'))?.answers?.experience).toBe('intermediate'))
    expect(await db.templates.toArray()).toEqual(before)
  }, 15_000)
})
