import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { db } from '../../db/db'
import { estimateTemplateSeconds } from '../../lib/time'
import { sampleAnswers } from '../../test/answers'
import { RebuildWorkoutCard } from './RebuildWorkoutCard'

const oldFichas = async () => {
  await db.profile.put({
    id: 'me',
    answers: sampleAnswers({ days: [1, 2, 3, 4, 5, 6], minutesPerWorkout: 90 }),
    onboarding: { status: 'done', at: 1 },
  })
  // A Push of the old builder: short for "76–90 min".
  await db.templates.put({ id: 'plan-push-a', name: 'Push A', order: 0, timeLimitMin: 90, items: [] })
}

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('new fichas after the builder changed', () => {
  it('offers new fichas, asks before replacing, then builds them inside the range', async () => {
    await oldFichas()
    const user = userEvent.setup()
    render(<RebuildWorkoutCard />)

    const card = await screen.findByRole('region', { name: 'Fichas novas com o tempo certo' })
    expect(card).toHaveTextContent('(76–90 min)')
    await user.click(screen.getByRole('button', { name: 'Montar fichas novas' }))
    expect(card).toHaveTextContent('Mudanças que você fez à mão nas fichas se perdem')
    await user.click(screen.getByRole('button', { name: 'Trocar as fichas' }))

    await waitFor(() => expect(screen.queryByRole('region')).not.toBeInTheDocument())
    const templates = await db.templates.toArray()
    expect(templates).toHaveLength(6)
    for (const t of templates) expect(estimateTemplateSeconds(t.items) / 60).toBeGreaterThanOrEqual(76)
  })

  it('"Agora não" keeps the fichas and does not ask again', async () => {
    await oldFichas()
    const user = userEvent.setup()
    render(<RebuildWorkoutCard />)

    await user.click(await screen.findByRole('button', { name: 'Agora não' }))
    await waitFor(() => expect(screen.queryByRole('region')).not.toBeInTheDocument())
    expect((await db.templates.get('plan-push-a'))?.items).toEqual([])
  })
})
