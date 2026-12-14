import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../app/App'
import { db } from '../../db/db'
import { useTour } from './tourStore'

// The tour opens lazy screens: load them once up front, so the test doesn't depend on how busy the machine is.
beforeAll(async () => {
  await Promise.all([import('../progress/ProgressPage'), import('../diet/DietPage'), import('../help/HelpPage')])
}, 60_000)

beforeEach(async () => {
  await db.delete()
  await db.open()
  useTour.setState({ step: null, started: false })
  window.location.hash = '#/fichas'
})

const step = (name: string) => screen.findByRole('dialog', { name }, { timeout: 5000 })

describe('tour of the app', () => {
  it('starts once after the first questions and presents every tab, then help', async () => {
    await db.profile.put({ id: 'me', onboarding: { status: 'skipped', at: 1 } })
    const user = userEvent.setup()
    render(<App />)

    expect(await step('Hoje')).toHaveTextContent('Vou te mostrar cada parte do app')
    expect(window.location.hash).toBe('#/')
    for (const [name, hash] of [
      ['Fichas', '#/fichas'],
      ['Progresso', '#/progresso'],
      ['Dieta', '#/dieta'],
      ['Ajustes', '#/ajustes'],
      ['Ajuda', '#/ajuda'],
    ] as const) {
      await user.click(screen.getByRole('button', { name: 'Próximo' }))
      expect(await step(name)).toBeInTheDocument()
      // Lazy screens (Progresso, Dieta, Ajuda) change the address once they are loaded.
      await waitFor(() => expect(window.location.hash).toBe(hash), { timeout: 5000 })
    }
    await user.click(screen.getByRole('button', { name: 'Começar a usar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(window.location.hash).toBe('#/'))
    await waitFor(async () => expect((await db.profile.get('me'))?.tour?.status).toBe('done'))
  })

  it('can be skipped, and seen again from the help screen', async () => {
    await db.profile.put({ id: 'me', onboarding: { status: 'done', at: 1 } })
    const user = userEvent.setup()
    render(<App />)
    await step('Hoje')
    await user.click(screen.getByRole('button', { name: 'Pular tour' }))
    await waitFor(async () => expect((await db.profile.get('me'))?.tour?.status).toBe('skipped'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(await screen.findByRole('link', { name: 'Ajuda' }))
    await user.click(await screen.findByRole('button', { name: 'Ver o tour do app de novo' }, { timeout: 5000 }))
    expect(await step('Hoje')).toBeInTheDocument()
  })

  it('does not start before the first questions', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Fichas' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
