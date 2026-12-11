import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from '../../app/routes'
import { db } from '../../db/db'
import { useWorkoutStore } from '../../store/workoutStore'
import { createSession, finishSession, jumpToExercise, logSet } from '../../lib/session'
import { increasedLoad } from '../../lib/progression'

const DAY = 86_400_000

async function finishedPush(startedAt: number, weightKg: number, reps: number) {
  const push = await db.templates.get('push')
  if (!push) throw new Error('seed')
  let s = createSession(push, startedAt, `old-${startedAt}`)
  for (let k = 0; k < 3; k++) s = logSet(s, 0, k, { weightKg, reps }, startedAt + k)
  await db.sessions.add(finishSession(s, startedAt + 3_600_000))
}

function renderAt(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
}

async function firstPushExercise() {
  const push = await db.templates.get('push')
  const exercise = await db.exercises.get(push?.items[0]?.exerciseId ?? '')
  const settings = await db.settings.get('app')
  if (!push || !exercise || !settings) throw new Error('seed')
  return { push, exercise, increment: settings.loadIncrements[exercise.equipment] }
}

beforeEach(async () => {
  await db.delete()
  await db.open()
  useWorkoutStore.setState({ session: null, loaded: false })
  vi.spyOn(window, 'confirm').mockReturnValue(true)
})

describe('double progression in gym mode', () => {
  it('top of the range last time → "subir carga" with the reason, and the new load pre-filled', async () => {
    const { push, increment } = await firstPushExercise()
    const top = push.items[0]?.repMax ?? 12
    await finishedPush(Date.now() - 3 * DAY, 20, top)
    await useWorkoutStore.getState().start('push')
    renderAt('/treino')

    const next = increasedLoad(20, increment)
    expect(await screen.findByText('↑ Subir carga')).toBeInTheDocument()
    expect(screen.getByText(/suba para/)).toHaveTextContent(`${next.toLocaleString('pt-BR')} kg`)
    expect(screen.getByLabelText('Carga')).toHaveValue(next.toLocaleString('pt-BR'))
  })
})

describe('changes during the workout saved in the template', () => {
  it('adds a set today and in the template', async () => {
    await useWorkoutStore.getState().start('push')
    renderAt('/treino')

    await userEvent.click(await screen.findByRole('button', { name: 'Séries' }))
    await userEvent.click(screen.getByRole('button', { name: 'Aumentar Séries hoje' }))
    await userEvent.click(screen.getByRole('switch', { name: /Salvar na ficha/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Salvar hoje e na ficha' }))

    expect(await screen.findByText(/agora com 4 séries/)).toBeInTheDocument()
    expect((await db.templates.get('push'))?.items[0]?.sets).toBe(4)
    expect(useWorkoutStore.getState().session?.entries[0]?.sets).toHaveLength(4)
    expect(screen.getByText(/Série 1 de 4/)).toBeInTheDocument()
  })

  it('"só hoje" leaves the template alone', async () => {
    await useWorkoutStore.getState().start('push')
    renderAt('/treino')
    await userEvent.click(await screen.findByRole('button', { name: 'Séries' }))
    await userEvent.click(screen.getByRole('button', { name: 'Diminuir Séries hoje' }))
    await userEvent.click(screen.getByRole('button', { name: 'Salvar só hoje' }))

    expect(useWorkoutStore.getState().session?.entries[0]?.sets).toHaveLength(2)
    expect((await db.templates.get('push'))?.items[0]?.sets).toBe(3)
  })

  it('swapping an exercise with "salvar na ficha" changes the template item', async () => {
    const push = await db.templates.get('push')
    const exercises = await db.exercises.toArray()
    const index = push?.items.findIndex((i) => exercises.find((e) => e.id === i.exerciseId)?.substituteIds.length) ?? -1
    const original = exercises.find((e) => e.id === push?.items[index]?.exerciseId)
    const substitute = exercises.find((e) => e.id === original?.substituteIds[0])
    if (!push || !substitute) throw new Error('seed: no exercise with a substitute in Push')
    await useWorkoutStore.getState().start('push')
    useWorkoutStore.getState().update((s) => jumpToExercise(s, index))
    renderAt('/treino')

    await userEvent.click(await screen.findByRole('button', { name: 'Trocar' }))
    await userEvent.click(screen.getByRole('switch', { name: /Salvar a troca na ficha/ }))
    await userEvent.click(screen.getByRole('button', { name: new RegExp(substitute.name) }))

    await waitFor(async () => expect((await db.templates.get('push'))?.items[index]?.exerciseId).toBe(substitute.id))
    expect(await screen.findByRole('heading', { name: substitute.name })).toBeInTheDocument()
  })
})

describe('deload', () => {
  it('after 6 weeks Hoje offers the deload; applying it halves the sets of the next workout', async () => {
    await finishedPush(Date.now() - 7 * 7 * DAY, 20, 10)
    renderAt('/')

    expect(await screen.findByText(/hora do deload/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar deload nesta semana' }))
    expect(await screen.findByText('Semana de deload ativa')).toBeInTheDocument()

    await useWorkoutStore.getState().start('push')
    const session = useWorkoutStore.getState().session
    expect(session?.isDeload).toBe(true)
    expect(session?.entries[0]?.sets).toHaveLength(2)
  })

  it('cancelling the deload goes back to the normal workout', async () => {
    await finishedPush(Date.now() - 7 * 7 * DAY, 20, 10)
    renderAt('/')
    await userEvent.click(await screen.findByRole('button', { name: 'Aplicar deload nesta semana' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar deload' }))
    expect(await screen.findByText(/hora do deload/)).toBeInTheDocument()
  })
})

describe('Ajustes', () => {
  it('accent color applies at once and is saved', async () => {
    renderAt('/ajustes')
    await userEvent.click(await screen.findByRole('radio', { name: 'Violeta' }))
    expect(document.documentElement.dataset.accent).toBe('violeta')
    await waitFor(async () => expect((await db.settings.get('app'))?.accent).toBe('violeta'))
  })

  it('load increments and deload weeks are editable', async () => {
    renderAt('/ajustes')
    await userEvent.selectOptions(await screen.findByLabelText(/Halter/), '2.5')
    await userEvent.click(screen.getByRole('button', { name: 'Aumentar Deload a cada (semanas)' }))
    await waitFor(async () => {
      const s = await db.settings.get('app')
      expect(s?.loadIncrements.dumbbell).toBe(2.5)
      expect(s?.deloadEveryWeeks).toBe(7)
    })
  })
})
