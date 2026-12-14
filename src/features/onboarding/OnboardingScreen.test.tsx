import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { db } from '../../db/db'
import { useAccount } from '../../cloud/accountFlow'
import { toIsoDate } from '../../lib/dates'
import { sampleAnswers } from '../../test/answers'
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
  it('asks, checks the answers, shows the plan and uses it', async () => {
    const user = userEvent.setup()
    render(<AppGate />)
    await click(user, 'Começar')()
    await typeNumber(user, '16')
    await click(user, 'Masculino')()
    await typeNumber(user, '168')
    await typeNumber(user, '57')
    await click(user, 'Ganhar massa muscular')()

    // A target below today's weight makes no sense when gaining.
    await typeNumber(user, '55')
    expect(await screen.findByRole('alert')).toHaveTextContent('precisa ser maior que o peso de hoje (57 kg)')
    await typeNumber(user, '64')

    await click(user, '6 meses a 2 anos')()
    for (const day of ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']) await click(user, day)()
    await click(user, 'Continuar (6 dias)')()
    await click(user, 'Até 75 min')()
    await click(user, 'Manhã')()
    await click(user, 'Academia completa')()
    await click(user, 'Continuar')()
    await click(user, 'Nenhuma')() // pains
    await click(user, 'Nenhum em especial')() // favorites
    await click(user, 'Nenhum em especial')() // avoid
    await user.type(await screen.findByRole('textbox', { name: 'Supino reto em kg' }), '40')
    await click(user, 'Continuar')()
    await click(user, 'Como de tudo')()

    const peanut = await screen.findByRole('button', { name: /Amendoim/ })
    await user.click(peanut)
    expect(peanut).toHaveAttribute('aria-pressed', 'true')
    expect(peanut).toHaveClass('text-danger')
    await click(user, 'Continuar')()
    await click(user, 'Nenhum')() // foods not eaten
    await click(user, 'Nenhum')() // liked foods
    await click(user, '6 refeições')()

    expect(await screen.findByRole('heading', { name: 'Treino · Push / Pull / Pernas (2×)' })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Alergias' })).toHaveTextContent('Sem amendoim')
    expect(screen.getByText(/Você tem menos de 18 anos/)).toBeInTheDocument()

    // Change one answer: straight back to the plan.
    await click(user, 'Mudar respostas')()
    await click(user, 'Mudar resposta: 57 kg')()
    await typeNumber(user, '58')
    await click(user, 'Usar este plano')()

    await nav()
    const templates = await db.templates.toArray()
    expect(templates.map((t) => t.id)).toContain('plan-push-a')
    expect(templates.some((t) => t.id === 'push')).toBe(false)
    const bench = templates.flatMap((t) => t.items).find((i) => i.exerciseId === 'supino-reto')
    expect(bench?.startKg).toBe(40)
    const settings = await db.settings.get('app')
    expect(settings?.dietPlan?.allergies).toEqual(['peanut'])
    expect(settings?.dietPlan?.meals).toHaveLength(6)
    expect((await db.bodyWeights.get(toIsoDate(new Date())))?.kg).toBe(58)
    expect((await db.profile.get('me'))?.onboarding?.status).toBe('done')
    expect(localStorage.getItem('treino.onboardingDraft.local')).toBeNull()
    // About 25 taps and a full plan build: longer than the 5 s default.
  }, 20_000)

  it('keeps the answers if the app closes mid-way, and "Voltar" goes to the previous question', async () => {
    const user = userEvent.setup()
    const view = render(<AppGate />)
    await click(user, 'Começar')()
    await typeNumber(user, '30')
    await click(user, 'Feminino')()
    view.unmount()

    render(<AppGate />)
    expect(await screen.findByText('Qual a sua altura?')).toBeInTheDocument()
    expect(screen.getByText('3 de 20')).toBeInTheDocument()
    await click(user, 'Voltar')()
    expect(await screen.findByText('Sexo biológico?')).toBeInTheDocument()
  })

  it('skipping keeps the current workouts and opens the app', async () => {
    const user = userEvent.setup()
    render(<AppGate />)
    await click(user, 'Pular — manter o treino e a dieta atuais')()
    await nav()
    expect(await db.templates.get('push')).toBeDefined()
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

  it('"Refazer perguntas" with saved answers opens the list, to change one and see the new plan', async () => {
    const user = userEvent.setup()
    useAccount.setState({ screen: { kind: 'local' } })
    await db.profile.put({ id: 'me', onboarding: { status: 'done', at: 1 }, answers: sampleAnswers({ mealsPerDay: 4 }) })
    window.location.hash = '#/perguntas'
    render(<AppGate />)
    expect(await screen.findByText('Toque numa resposta para mudar.')).toBeInTheDocument()
    await click(user, 'Mudar resposta: 4 refeições')()
    await click(user, '5 refeições')()
    expect(await screen.findByRole('heading', { name: /^Treino · / })).toBeInTheDocument()
  })
})
