import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'

describe('App shell', () => {
  it('shows the bottom navigation with the 5 sections', () => {
    render(<App />)
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' })
    for (const label of ['Hoje', 'Fichas', 'Progresso', 'Dieta', 'Ajustes']) {
      expect(nav).toHaveTextContent(label)
    }
  })

  it('lists the seeded templates with estimated time', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('link', { name: /Fichas/ }))
    expect(await screen.findByRole('heading', { name: 'Push' })).toBeInTheDocument()
    expect(await screen.findByText(/71,5 min/)).toBeInTheDocument()
    expect(screen.getByText(/60 min/)).toBeInTheDocument()
  })
})
