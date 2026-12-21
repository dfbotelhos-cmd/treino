import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from '../../../app/routes'
import { db } from '../../../db/db'
import { sampleAnswers } from '../../../test/answers'
import { addSampleWorkout } from '../../../test/sampleWorkout'

function renderAt(path: string) {
  return render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
}

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('Monte seu treino', () => {
  it('days from the answers, a split, then each new ficha to fill with exercises', async () => {
    const user = userEvent.setup()
    await db.profile.put({ id: 'me', answers: sampleAnswers({ days: [1, 3, 5] }) })
    renderAt('/fichas/montar')

    // 3 days: whole body is the suggestion.
    expect(await screen.findByRole('radio', { name: /^Corpo todo/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: /^Corpo todo/ })).toHaveTextContent('Sugestão para 3 dias')
    expect(screen.getByRole('button', { name: 'Seg' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByText('Suas fichas atuais')).not.toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: /Push \/ Pull \/ Pernas/ }))
    const week = screen.getByRole('heading', { name: '4. Sua semana' }).parentElement!
    expect(within(week).getByText('Segunda').nextSibling).toHaveTextContent('Push')
    expect(within(week).getByText('Quarta').nextSibling).toHaveTextContent('Pull')
    expect(within(week).getByText('Sexta').nextSibling).toHaveTextContent('Pernas')
    expect(within(week).getByText('Terça').nextSibling).toHaveTextContent('Descanso')

    await user.click(screen.getByRole('button', { name: 'Criar as 3 fichas' }))
    expect(await screen.findByText('Ficha 1 de 3: escolha os exercícios')).toBeInTheDocument()
    expect(await screen.findByLabelText(/^Nome da ficha/)).toHaveValue('Push')

    await user.click(screen.getByRole('button', { name: '+ Adicionar exercícios' }))
    await user.click(screen.getByRole('button', { name: /^Supino reto/ }))
    await user.click(screen.getByRole('button', { name: 'Pronto (1 na ficha)' }))
    await user.click(await screen.findByRole('link', { name: 'Próxima ficha: Pull →' }))
    expect(await screen.findByText('Ficha 2 de 3: escolha os exercícios')).toBeInTheDocument()

    const templates = await db.templates.orderBy('order').toArray()
    expect(templates.map((t) => t.name)).toEqual(['Push', 'Pull', 'Pernas'])
    await waitFor(async () => expect((await db.templates.get(templates[0]!.id))?.items).toHaveLength(1))
    expect((await db.weekPlan.get(1))?.templateId).toBe(templates[0]!.id)
  })

  it('two versions of each workout: Push A, Pull A, Pernas A, Push B, Pull B, Pernas B', async () => {
    const user = userEvent.setup()
    await db.profile.put({ id: 'me', answers: sampleAnswers({ days: [1, 2, 3, 4, 5, 6] }) })
    renderAt('/fichas/montar')

    expect(await screen.findByRole('radio', { name: /Push \/ Pull \/ Pernas/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: /^Uma versão/ })).toHaveAttribute('aria-checked', 'true')
    const two = screen.getByRole('radio', { name: /^Duas versões \(A e B\)/ })
    expect(two).toHaveTextContent('Push A e Push B, com exercícios diferentes, uma depois da outra. São 6 fichas.')
    await user.click(two)

    const week = screen.getByRole('heading', { name: '4. Sua semana' }).parentElement!
    expect(within(week).getByText('Segunda').nextSibling).toHaveTextContent('Push A')
    expect(within(week).getByText('Quinta').nextSibling).toHaveTextContent('Push B')
    expect(within(week).getByText('Sábado').nextSibling).toHaveTextContent('Pernas B')
    expect(within(week).queryByText(/sem dia fixo/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Criar as 6 fichas' }))
    expect(await screen.findByText('Ficha 1 de 6: escolha os exercícios')).toBeInTheDocument()
    const templates = await db.templates.orderBy('order').toArray()
    expect(templates.map((t) => t.name)).toEqual(['Push A', 'Pull A', 'Pernas A', 'Push B', 'Pull B', 'Pernas B'])
  })

  it('more fichas than days: says which ones have no day', async () => {
    const user = userEvent.setup()
    await db.profile.put({ id: 'me', answers: sampleAnswers({ days: [1, 3, 5] }) })
    renderAt('/fichas/montar')
    await user.click(await screen.findByRole('radio', { name: /Push \/ Pull \/ Pernas/ }))
    await user.click(screen.getByRole('radio', { name: /^Duas versões/ }))
    expect(screen.getByText(/sem dia fixo/)).toHaveTextContent(
      'Push B, Pull B e Pernas B ficam sem dia fixo: com 3 dias de treino, cabem 3 fichas na semana.',
    )
  })

  it('"Do meu jeito" starts from the names on screen; repeated names are refused', async () => {
    const user = userEvent.setup()
    await addSampleWorkout(db)
    renderAt('/fichas/montar')

    await user.click(await screen.findByRole('radio', { name: /Dois treinos que se revezam/ }))
    await user.click(screen.getByRole('radio', { name: /Do meu jeito/ }))
    expect(screen.getByRole('textbox', { name: 'Nome da ficha 1' })).toHaveValue('Treino A')
    await user.clear(screen.getByRole('textbox', { name: 'Nome da ficha 2' }))
    await user.type(screen.getByRole('textbox', { name: 'Nome da ficha 2' }), 'treino a')
    // There are fichas already: replacing them is the default, and history stays.
    expect(screen.getByRole('radio', { name: 'Trocar as 5 fichas atuais por estas' })).toHaveAttribute('aria-checked', 'true')
    await user.click(screen.getByRole('button', { name: 'Criar as 2 fichas' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Duas fichas com o mesmo nome')
    expect(await db.templates.count()).toBe(5)
  })
})
