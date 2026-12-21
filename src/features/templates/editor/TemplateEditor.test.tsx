import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TemplateEditor } from './TemplateEditor'
import { sampleTemplates } from '../../../test/sampleWorkout'
import { seedExercises } from '../../../db/seed/exercises'
import { db } from '../../../db/db'

const exercises = new Map(seedExercises.map((e) => [e.id, e]))
const push = sampleTemplates.find((t) => t.id === 'push')
if (!push) throw new Error('seed')

beforeEach(async () => {
  await db.delete()
  await db.open()
})

const timeText = () => screen.getByText(/exercícios · cerca de/).textContent ?? ''

describe('TemplateEditor', () => {
  it('estimated time updates live while editing', async () => {
    const user = userEvent.setup()
    render(<TemplateEditor initial={push} exercises={exercises} />)
    expect(timeText()).toContain('60 min')

    await user.click(screen.getByRole('button', { name: /^Supino reto/ }))
    await user.click(screen.getByRole('button', { name: 'Aumentar Séries' }))
    // one more set of 60 s exec + 2 min rest
    expect(timeText()).toContain('63 min')
  })

  it('an empty name blocks saving and is flagged', async () => {
    const user = userEvent.setup()
    const put = vi.spyOn(db.templates, 'put')
    render(<TemplateEditor initial={push} exercises={exercises} />)
    await user.clear(screen.getByLabelText(/^Nome da ficha/))
    expect(screen.getByText(/Não salvo: corrija/)).toBeInTheDocument()
    expect(put).not.toHaveBeenCalled()
    put.mockRestore()
  })

  it('adds several exercises in a row, marked in the list, with a usual start', async () => {
    const user = userEvent.setup()
    render(<TemplateEditor initial={{ ...push, items: [] }} exercises={exercises} />)
    expect(screen.getByText(/Ficha vazia/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '+ Adicionar exercícios' }))
    const sheet = screen.getByRole('dialog', { name: 'Adicionar exercícios' })
    await user.click(within(sheet).getByRole('button', { name: /^Supino reto/ }))
    await user.click(within(sheet).getByRole('button', { name: /^Rosca diretaBíceps/ }))
    expect(within(sheet).getByRole('status')).toHaveTextContent('✓ Rosca direta entrou na ficha (2 na ficha).')
    expect(within(sheet).getByRole('button', { name: /^Supino reto/ })).toHaveTextContent('✓ na ficha')
    expect(within(sheet).getByRole('button', { name: /^Supino reto/ })).toHaveAttribute('aria-pressed', 'true')
    await user.click(within(sheet).getByRole('button', { name: 'Pronto (2 na ficha)' }))

    expect(screen.getByRole('button', { name: /^Supino reto/ })).toHaveTextContent('3 séries · 8–12 reps · descanso 2 min')
    expect(screen.getByRole('button', { name: /^Rosca direta3 séries/ })).toHaveTextContent('3 séries · 10–15 reps · descanso 1min30')
    await vi.waitFor(async () => expect((await db.templates.get('push'))?.items.map((i) => i.exerciseId)).toEqual(['supino-reto', 'rosca-direta']))
  })

  it('changes the order with the arrows on each exercise, without opening it', async () => {
    const user = userEvent.setup()
    render(<TemplateEditor initial={push} exercises={exercises} />)
    const firstId = push.items[0]?.exerciseId
    const bench = push.items[1]
    if (!firstId || bench?.exerciseId !== 'supino-reto') throw new Error('sample')
    expect(screen.getByRole('button', { name: `Subir ${exercises.get(firstId)?.name}` })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Subir Supino reto' }))
    await vi.waitFor(async () => {
      const saved = await db.templates.get('push')
      expect(saved?.items.slice(0, 2).map((i) => i.exerciseId)).toEqual(['supino-reto', firstId])
    })
    expect(screen.getByRole('button', { name: 'Subir Supino reto' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Aumentar Séries' })).not.toBeInTheDocument() // still closed
  })

  it('the same exercise never goes in twice: a second tap in the list takes it out', async () => {
    const user = userEvent.setup()
    render(<TemplateEditor initial={{ ...push, items: [] }} exercises={exercises} />)
    await user.click(screen.getByRole('button', { name: '+ Adicionar exercícios' }))
    const sheet = screen.getByRole('dialog', { name: 'Adicionar exercícios' })
    await user.click(within(sheet).getByRole('button', { name: /^Elevação lateral(✓ na ficha)?Ombro lateral/ }))
    await user.click(within(sheet).getByRole('button', { name: /^Elevação lateral(✓ na ficha)?Ombro lateral/ }))
    expect(within(sheet).getByRole('status')).toHaveTextContent('✕ Elevação lateral saiu da ficha (0 na ficha).')
    expect(within(sheet).getByRole('button', { name: /^Elevação lateral(✓ na ficha)?Ombro lateral/ })).toHaveAttribute('aria-pressed', 'false')
    await user.click(within(sheet).getByRole('button', { name: /^Elevação lateral(✓ na ficha)?Ombro lateral/ }))
    await user.click(within(sheet).getByRole('button', { name: 'Pronto (1 na ficha)' }))
    expect(screen.getAllByRole('button', { name: /^Tirar .* da ficha$/ })).toHaveLength(1)
  })

  it('✕ takes an exercise out at once, and Desfazer brings it back in its place', async () => {
    const user = userEvent.setup()
    render(<TemplateEditor initial={push} exercises={exercises} />)
    const before = push.items.map((i) => i.exerciseId)
    await user.click(screen.getByRole('button', { name: 'Tirar Supino reto da ficha' }))
    expect(screen.queryByRole('button', { name: /^Supino reto/ })).not.toBeInTheDocument()
    expect(screen.getByText('Supino reto saiu da ficha.')).toBeInTheDocument()
    await vi.waitFor(async () => expect((await db.templates.get('push'))?.items).toHaveLength(before.length - 1))

    await user.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(screen.queryByText('Supino reto saiu da ficha.')).not.toBeInTheDocument()
    await vi.waitFor(async () => expect((await db.templates.get('push'))?.items.map((i) => i.exerciseId)).toEqual(before))
  })

  it('valid edits are saved to the database', async () => {
    const user = userEvent.setup()
    render(<TemplateEditor initial={push} exercises={exercises} />)
    await user.click(screen.getByRole('button', { name: /^Supino reto/ }))
    await user.click(screen.getByRole('button', { name: 'Aumentar Séries' }))
    await vi.waitFor(async () => {
      const saved = await db.templates.get('push')
      expect(saved?.items[1]?.sets).toBe(4)
    })
  })
})
