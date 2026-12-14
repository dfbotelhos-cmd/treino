import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from '../../app/routes'
import { db } from '../../db/db'
import { seedExercises } from '../../db/seed/exercises'
import { toIsoDate } from '../../lib/dates'
import { buildPlan } from '../../lib/plan/buildPlan'
import { sampleAnswers } from '../../test/answers'
import './DietPage' // lazy route: load it before the tests

function renderAt(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
}

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('Dieta', () => {
  it('marking meals updates today’s totals and is saved for the day', async () => {
    renderAt('/dieta')
    const totals = await screen.findByRole('region', { name: 'Totais de hoje' })
    expect(within(totals).getByText('Calorias').nextSibling).toHaveTextContent('0 de 3.000 kcal')

    await userEvent.click(screen.getByRole('checkbox', { name: /Feito: Café da manhã/ }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Feito: Almoço (antes da escola)' }))

    await waitFor(() => expect(within(totals).getByText('Calorias').nextSibling).toHaveTextContent('1.330 de 3.000 kcal'))
    expect(within(totals).getByText('Proteína').nextSibling).toHaveTextContent('68 de 160 g')
    expect(within(totals).getByRole('status')).toHaveTextContent('Faltam 1.670 kcal e 92 g de proteína.')
    expect((await db.dietLogs.get(toIsoDate(new Date())))?.doneMealIds).toEqual(['breakfast', 'lunch'])

    await userEvent.click(screen.getByRole('checkbox', { name: 'Feito: Almoço (antes da escola)' }))
    await waitFor(() => expect(within(totals).getByText('Calorias').nextSibling).toHaveTextContent('630 de 3.000 kcal'))
  })

  it('"Posso comer?" warns in red about vitamin C and asks to check labels', async () => {
    renderAt('/dieta')
    const input = await screen.findByRole('textbox', { name: 'Posso comer?' })
    await userEvent.type(input, 'Suco de laranja')
    const checker = screen.getByRole('region', { name: 'Posso comer?' })
    expect(within(checker).getByRole('status')).toHaveTextContent('Evite: laranja')

    await userEvent.clear(input)
    await userEvent.type(input, 'banana')
    expect(within(checker).getByRole('status')).toHaveTextContent('Pode usar à vontade')

    await userEvent.clear(input)
    await userEvent.type(input, 'granola')
    expect(within(checker).getByRole('status')).toHaveTextContent('Confira o rótulo')
  })

  it('shows swaps and the avoid list', async () => {
    renderAt('/dieta')
    expect(await screen.findByRole('heading', { name: 'Trocas equivalentes' })).toBeInTheDocument()
    expect(screen.getByText(/120 g peixe/)).toBeInTheDocument()
    const avoid = screen.getByRole('list', { name: 'Evitar ou limitar' })
    expect(within(avoid).getByText(/laranja/)).toHaveClass('text-danger')
  })

  it('with a plan from the first questions: its menu, allergens in red, no vitamin C lists', async () => {
    const answers = sampleAnswers({ allergies: ['peanut'], dislikedFoodIds: ['ovo'], mealsPerDay: 4 })
    const plan = buildPlan(answers, seedExercises, new Date(2026, 11, 11))
    await db.settings.update('app', { dietPlan: plan.diet, dietTargets: { kcal: plan.energy.kcal, proteinG: plan.energy.proteinG } })
    renderAt('/dieta')

    const menu = await screen.findByRole('list', { name: 'Cardápio do dia' })
    expect(within(menu).getAllByRole('checkbox')).toHaveLength(4)
    expect(screen.getByRole('region', { name: 'Alergias' })).toHaveTextContent('Sem amendoim')
    expect(screen.queryByRole('list', { name: 'Evitar ou limitar' })).not.toBeInTheDocument()
    expect(screen.getByText(/refaça as perguntas em Ajustes/)).toBeInTheDocument()

    const input = screen.getByRole('textbox', { name: 'Posso comer?' })
    await userEvent.type(input, 'paçoca de amendoim')
    const checker = screen.getByRole('region', { name: 'Posso comer?' })
    expect(within(checker).getByRole('status')).toHaveTextContent('Evite: paçoca, amendoim')
    expect(within(checker).getByText('amendoim', { selector: 'mark' })).toHaveClass('text-danger')
    await userEvent.clear(input)
    await userEvent.type(input, 'omelete de ovo')
    expect(within(checker).getByRole('status')).toHaveTextContent('Evite: ovo')
  })

  it('targets come from Ajustes', async () => {
    renderAt('/ajustes')
    await userEvent.click(await screen.findByRole('button', { name: 'Aumentar Calorias (kcal)' }))
    await waitFor(async () => expect((await db.settings.get('app'))?.dietTargets.kcal).toBe(3050))
  })
})
