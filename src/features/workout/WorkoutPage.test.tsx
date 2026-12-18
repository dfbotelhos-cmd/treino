import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from '../../app/routes'
import { db } from '../../db/db'
import { useWorkoutStore } from '../../store/workoutStore'
import { createSession, finishSession, logSet } from '../../lib/session'
import { addSampleWorkout } from '../../test/sampleWorkout'

async function seedHistory() {
  const push = await db.templates.get('push')
  if (!push) throw new Error('seed')
  const t0 = Date.now() - 3 * 86_400_000
  let s = createSession(push, t0, 'old')
  for (let k = 0; k < 3; k++) s = logSet(s, 0, k, { weightKg: 20, reps: 10 }, t0 + k)
  await db.sessions.add(finishSession(s, t0 + 3_600_000))
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

beforeEach(async () => {
  await db.delete()
  await db.open()
  await addSampleWorkout(db)
  useWorkoutStore.setState({ session: null, loaded: false })
  vi.spyOn(window, 'confirm').mockReturnValue(true)
})

describe('gym mode', () => {
  it('pre-fills last time and logs a set with a single tap, starting the rest timer', async () => {
    await seedHistory()
    await useWorkoutStore.getState().start('push')
    renderAt('/treino')

    expect(await screen.findByText('3×10 com 20 kg')).toBeInTheDocument()
    await userEvent.click(await screen.findByRole('button', { name: '✓ Série 1 feita' }))

    const saved = await db.sessions.where('status').equals('inProgress').first()
    expect(saved?.entries[0]?.sets[0]).toMatchObject({ weightKg: 20, reps: 10 })
    expect(screen.getByRole('region', { name: 'Descanso' })).toBeInTheDocument()
    expect(screen.getByRole('timer')).toHaveTextContent(/^[12]:\d\d$/)
    expect(screen.getByRole('button', { name: '✓ Série 2 feita' })).toBeInTheDocument()
  })

  it('reopening the app resumes the same set and rest', async () => {
    await useWorkoutStore.getState().start('push')
    useWorkoutStore.getState().update((s) => logSet(s, 0, 0, { weightKg: 18, reps: 12 }, Date.now()))
    // simulate closing the app: memory is gone, only IndexedDB remains
    useWorkoutStore.setState({ session: null, loaded: false })

    renderAt('/')
    expect(await screen.findByRole('button', { name: '✓ Série 2 feita' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Descanso' })).toBeInTheDocument()
    expect(screen.getByLabelText('Carga')).toHaveValue('18')
  })

  it('finishing shows the summary with real vs estimated time and records', async () => {
    await seedHistory()
    await useWorkoutStore.getState().start('push')
    useWorkoutStore.getState().update((s) => logSet(s, 0, 0, { weightKg: 22, reps: 10 }, Date.now()))
    renderAt('/treino')

    await userEvent.click(await screen.findByRole('button', { name: 'Finalizar' }))
    expect(await screen.findByRole('heading', { name: 'Treino finalizado' })).toBeInTheDocument()
    expect(screen.getByText('Estimada')).toBeInTheDocument()
    expect(screen.getByText(/carga máxima/)).toHaveTextContent('22 kg')
    expect(await db.sessions.where('status').equals('inProgress').count()).toBe(0)
  })
})
