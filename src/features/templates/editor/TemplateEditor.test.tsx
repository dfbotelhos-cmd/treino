import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TemplateEditor } from './TemplateEditor'
import { seedTemplates } from '../../../db/seed/templates'
import { seedExercises } from '../../../db/seed/exercises'
import { db } from '../../../db/db'

const exercises = new Map(seedExercises.map((e) => [e.id, e]))
const push = seedTemplates.find((t) => t.id === 'push')
if (!push) throw new Error('seed')

beforeEach(async () => {
  await db.delete()
  await db.open()
})

const timeText = () => screen.getByText(/⏱/).textContent ?? ''

describe('TemplateEditor', () => {
  it('total time updates live while editing', async () => {
    const user = userEvent.setup()
    render(<TemplateEditor initial={push} exercises={exercises} />)
    expect(timeText()).toContain('60 min')

    await user.click(screen.getByRole('button', { name: /Supino reto/ }))
    await user.click(screen.getByRole('button', { name: 'Aumentar Séries' }))
    // one more set of 60 s exec + 2 min rest
    expect(timeText()).toContain('63 min')
  })

  it('over the limit: clear warning + savings that can be applied', async () => {
    const user = userEvent.setup()
    render(<TemplateEditor initial={{ ...push, timeLimitMin: 55 }} exercises={exercises} />)
    expect(screen.getByRole('alert')).toHaveTextContent('5 min acima do limite')

    const panel = screen.getByRole('region', { name: 'Sugestões para economizar tempo' })
    const first = within(panel).getAllByRole('listitem')[0]
    if (!first) throw new Error('no suggestion')
    await user.click(within(first).getByRole('button', { name: 'Aplicar' }))
    expect(timeText()).not.toContain('60 min')
  })

  it('empty "por quê" blocks saving and is flagged', async () => {
    const user = userEvent.setup()
    const put = vi.spyOn(db.templates, 'put')
    render(<TemplateEditor initial={push} exercises={exercises} />)
    await user.click(screen.getByRole('button', { name: /Supino reto/ }))
    await user.clear(screen.getByLabelText(/^Por quê/))
    expect(screen.getByText(/Não salvo: corrija/)).toBeInTheDocument()
    expect(screen.getByText(/Obrigatório: diga por que/)).toBeInTheDocument()
    expect(put).not.toHaveBeenCalled()
    put.mockRestore()
  })

  it('valid edits are saved to the database', async () => {
    const user = userEvent.setup()
    render(<TemplateEditor initial={push} exercises={exercises} />)
    await user.click(screen.getByRole('button', { name: /Supino reto/ }))
    await user.click(screen.getByRole('button', { name: 'Aumentar Séries' }))
    await vi.waitFor(async () => {
      const saved = await db.templates.get('push')
      expect(saved?.items[1]?.sets).toBe(4)
    })
  })
})
