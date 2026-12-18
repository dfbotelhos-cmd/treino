import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from '../../app/routes'
import { db } from '../../db/db'
import { createSession, finishSession, logSet } from '../../lib/session'
// The pages are lazy routes; loading them here keeps the first test from waiting for the import.
import './ProgressPage'
import './exercises/ExerciseProgressPage'
import { addSampleWorkout } from '../../test/sampleWorkout'

const DAY = 86_400_000
const hasText = (text: string) => (name: string) => name.includes(text)

/** A finished Push with the first exercise done 3×reps at weightKg. */
async function finishedPush(id: string, startedAt: number, weightKg: number, reps: number) {
  const push = await db.templates.get('push')
  if (!push) throw new Error('seed')
  let s = createSession(push, startedAt, id)
  for (let k = 0; k < 3; k++) s = logSet(s, 0, k, { weightKg, reps }, startedAt + k)
  await db.sessions.add(finishSession(s, startedAt + 3_600_000))
  const ex = await db.exercises.get(push.items[0]?.exerciseId ?? '')
  if (!ex) throw new Error('seed')
  return ex
}

function renderAt(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
}

beforeEach(async () => {
  await db.delete()
  await db.open()
  await addSampleWorkout(db)
  vi.spyOn(window, 'confirm').mockReturnValue(true)
})

describe('Progresso → Treinos', () => {
  it('lists finished workouts; one opens its detail with what was done', async () => {
    const ex = await finishedPush('a', Date.now() - 2 * DAY, 20, 10)
    renderAt('/progresso')

    expect(await screen.findByRole('tab', { name: 'Treinos', selected: true })).toBeInTheDocument()
    expect((await screen.findByText('Total')).nextSibling).toHaveTextContent('1')
    const calendar = screen.getByRole('region', { name: 'Calendário de treinos' })
    expect(within(calendar).getByRole('link', { name: hasText('Push') })).toBeInTheDocument()
    const history = screen.getByRole('heading', { name: 'Histórico' }).nextElementSibling as HTMLElement
    await userEvent.click(within(history).getByRole('link', { name: hasText('Push') }))

    expect(await screen.findByRole('button', { name: '← Voltar' })).toBeInTheDocument()
    const list = screen.getByRole('heading', { name: 'Exercícios' }).nextElementSibling as HTMLElement
    expect(within(list).getByText(ex.name)).toBeInTheDocument()
    expect(within(list).getByText('3×10 com 20 kg')).toBeInTheDocument()
    expect(screen.queryByText('Para o próximo treino')).not.toBeInTheDocument()
  })

  it('empty state when nothing was trained', async () => {
    renderAt('/progresso')
    expect(await screen.findByText(/Nenhum treino finalizado ainda/)).toBeInTheDocument()
  })
})

describe('Progresso → Exercícios', () => {
  it('opens an exercise with records and its history table', async () => {
    await finishedPush('a', Date.now() - 4 * DAY, 20, 10)
    const ex = await finishedPush('b', Date.now() - 2 * DAY, 22, 8)
    renderAt('/progresso?aba=exercicios')

    await userEvent.click(await screen.findByRole('link', { name: hasText(ex.name) }))
    expect(await screen.findByRole('heading', { name: ex.name })).toBeInTheDocument()
    expect(screen.getByText('Carga máx.').nextSibling).toHaveTextContent('22 kg')
    expect(screen.getByRole('img', { name: /Carga máxima e 1RM estimado/ })).toBeInTheDocument()
    const rows = screen.getAllByRole('row')
    expect(rows[1]).toHaveTextContent('3×8 com 22 kg') // newest first
    expect(rows[2]).toHaveTextContent('3×10 com 20 kg')
  })
})

describe('Progresso → Músculos', () => {
  it('this week shows done vs planned sets per muscle against 10–20', async () => {
    renderAt('/progresso?aba=musculos')
    expect(await screen.findByRole('heading', { name: 'Esta semana' })).toBeInTheDocument()
    expect(screen.getByText('Peito')).toBeInTheDocument()
    expect(screen.getAllByText(/^0 de \d/).length).toBeGreaterThan(3)
    expect(screen.getAllByText(/na faixa|abaixo|acima/).length).toBeGreaterThan(3)
    expect(screen.getByText(/comparam o plano com a faixa/)).toBeInTheDocument()
  })
})

describe('Progresso → Peso', () => {
  it('saves a weigh-in, shows the average and lets you delete it', async () => {
    renderAt('/progresso?aba=peso')
    const kg = await screen.findByRole('textbox', { name: 'Peso' })
    await userEvent.clear(kg)
    await userEvent.type(kg, '57,4')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar pesagem' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Pesagem salva: 57,4 kg.')
    await waitFor(async () => expect(await db.bodyWeights.count()).toBe(1))
    const [avgTile] = await screen.findAllByText('Média 4 sem.') // tile first, then the table header
    expect(avgTile?.nextSibling).toHaveTextContent('57,4 kg')
    expect(screen.getByRole('button', { name: 'Atualizar pesagem' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Apagar pesagem/ }))
    await waitFor(async () => expect(await db.bodyWeights.count()).toBe(0))
  })
})
