import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ExerciseBrowser } from './ExerciseBrowser'
import { seedExercises } from '../../db/seed/exercises'

const names = () => screen.getAllByRole('listitem').map((li) => li.querySelector('span')?.textContent)

describe('ExerciseBrowser', () => {
  it('searches ignoring accents and case', async () => {
    render(<ExerciseBrowser exercises={seedExercises} onSelect={vi.fn()} />)
    await userEvent.type(screen.getByLabelText('Buscar exercício'), 'ELEVACAO')
    expect(names()).toEqual(['Elevação lateral', 'Elevação lateral no cabo'])
  })

  it('filters by primary muscle', async () => {
    render(<ExerciseBrowser exercises={seedExercises} onSelect={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Tríceps' }))
    expect(names()).toEqual(['Tríceps francês (acima da cabeça)', 'Tríceps pulley', 'Tríceps testa'])
  })

  it('hides archived exercises', () => {
    const list = seedExercises.map((e) => (e.id === 'supino-reto' ? { ...e, archived: true } : e))
    render(<ExerciseBrowser exercises={list} onSelect={vi.fn()} />)
    expect(screen.queryByText('Supino reto')).not.toBeInTheDocument()
  })
})
