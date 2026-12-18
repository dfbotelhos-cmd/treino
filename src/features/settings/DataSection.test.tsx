import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from '../../app/routes'
import { db } from '../../db/db'
import { seedExercises } from '../../db/seed/exercises'
import { at, session } from '../../lib/testSessions'
import { saveFile } from './saveFile'
import { addSampleWorkout } from '../../test/sampleWorkout'

vi.mock('./saveFile', () => ({ saveFile: vi.fn(async () => true) }))
const saved = vi.mocked(saveFile)

function renderAt(path: string) {
  return render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
}

const exId = seedExercises[0]!.id

/** A new browser: a new account has no fichas until a backup (or the person) brings them. */
async function freshBrowser() {
  await db.delete()
  await db.open()
}

beforeEach(async () => {
  saved.mockClear()
  await freshBrowser()
  await addSampleWorkout(db)
})

describe('Ajustes → Dados', () => {
  it('a backup saved here restores everything in another browser', async () => {
    await db.sessions.add(session('s1', at(2026, 11, 3), { [exId]: [[20, 10], [20, 9]] }))
    await db.sessions.add(session('s2', at(2026, 12, 8), { [exId]: [[22.5, 8]] }))
    await db.bodyWeights.bulkAdd([{ date: '2026-12-01', kg: 57.3 }, { date: '2026-12-08', kg: 57.6 }])
    await db.settings.update('app', { accent: 'violeta', soundEnabled: false })
    await db.templates.update('push', { name: 'Push editado' })

    const firstBrowser = renderAt('/ajustes')
    // First render of a lazy page: slow when the whole suite runs in parallel.
    expect(await screen.findByText(/Último backup: nunca/, {}, { timeout: 5000 })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Salvar backup (JSON)' }))
    expect(await screen.findByRole('status')).toHaveTextContent(/Backup salvo: vortex-backup-\d{4}-\d{2}-\d{2}\.json/)
    expect(await screen.findByText(/Último backup: hoje/)).toBeInTheDocument()
    const [name, json, type] = saved.mock.calls[0]!
    expect(type).toBe('application/json')

    // Another browser: empty database, only the seed.
    firstBrowser.unmount()
    await freshBrowser()
    renderAt('/ajustes')
    const input = await screen.findByLabelText('Restaurar backup…')
    await userEvent.upload(input, new File([json], name, { type: 'application/json' }))

    const dialog = await screen.findByRole('alertdialog', { name: 'Restaurar este backup?' })
    expect(dialog).toHaveTextContent('2 treinos (3 nov 2026 a 8 dez 2026)')
    expect(dialog).toHaveTextContent('2 pesagens')
    expect(dialog).not.toHaveTextContent('dieta')
    expect(dialog).toHaveTextContent('apaga e substitui todos os dados')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Restaurar' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Backup restaurado: 2 treinos e 2 pesagens.')
    expect(await db.sessions.count()).toBe(2)
    expect((await db.sessions.get('s2'))?.entries[0]?.sets[0]).toMatchObject({ weightKg: 22.5, reps: 8 })
    expect(await db.bodyWeights.toArray()).toEqual([{ date: '2026-12-01', kg: 57.3 }, { date: '2026-12-08', kg: 57.6 }])
    expect((await db.templates.get('push'))?.name).toBe('Push editado')
    expect(await db.settings.get('app')).toMatchObject({ accent: 'violeta', soundEnabled: false })
    expect(document.documentElement.dataset.accent).toBe('violeta')
    // The restored phone does not nag right away: the file says when it was made.
    expect(await screen.findByText(/Último backup: hoje/)).toBeInTheDocument()
  })

  it('a wrong file changes nothing and says why', async () => {
    renderAt('/ajustes')
    const input = await screen.findByLabelText('Restaurar backup…')
    await userEvent.upload(input, new File(['{"foo":1}'], 'outro.json', { type: 'application/json' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Este arquivo não é um backup do Vortex Progression.')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('cancel keeps the data', async () => {
    await db.bodyWeights.add({ date: '2026-12-08', kg: 57.6 })
    renderAt('/ajustes')
    await userEvent.click(await screen.findByRole('button', { name: 'Salvar backup (JSON)' }))
    await screen.findByRole('status')
    const [name, json] = saved.mock.calls[0]!
    await db.bodyWeights.add({ date: '2026-12-15', kg: 57.9 })

    await userEvent.upload(screen.getByLabelText('Restaurar backup…'), new File([json], name))
    const dialog = await screen.findByRole('alertdialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(await db.bodyWeights.count()).toBe(2)
  })

  it('exports sets and weigh-ins as CSV', async () => {
    renderAt('/ajustes')
    expect(await screen.findByRole('button', { name: 'Séries' })).toBeDisabled()

    await db.sessions.add(session('s1', at(2026, 12, 8), { [exId]: [[20, 10]] }))
    await db.bodyWeights.add({ date: '2026-12-08', kg: 57.6 })
    await waitFor(() => expect(screen.getByRole('button', { name: 'Séries' })).toBeEnabled())

    await userEvent.click(screen.getByRole('button', { name: 'Séries' }))
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1))
    const [name, csv, type] = saved.mock.calls[0]!
    expect(name).toMatch(/^treino-series-\d{4}-\d{2}-\d{2}\.csv$/)
    expect(type).toBe('text/csv')
    expect(csv).toContain(`2026-12-08;08:00;Treino;não;${seedExercises[0]!.name};;1;20;10;;26,7;`)

    await userEvent.click(screen.getByRole('button', { name: 'Pesagens' }))
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(2))
    expect(saved.mock.calls[1]![1]).toContain('2026-12-08;57,6;57,6')
  })

  it('"Hoje" reminds to back up after a workout when it has been 2 weeks', async () => {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 1).getTime()
    await db.sessions.add(session('old', today - 20 * 86_400_000, { [exId]: [[20, 10]] }))
    await db.sessions.add(session('today', today, { [exId]: [[20, 10]] }))
    renderAt('/')
    const link = await screen.findByRole('link', { name: /Você ainda não fez backup/ })
    expect(link).toHaveAttribute('href', '/ajustes#dados')
  })
})
