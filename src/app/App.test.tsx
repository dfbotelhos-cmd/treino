import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'

describe('App shell', () => {
  it('shows the bottom navigation with the 4 sections', () => {
    render(<App />)
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' })
    for (const label of ['Hoje', 'Fichas', 'Progresso', 'Ajustes']) {
      expect(nav).toHaveTextContent(label)
    }
  })

  it('starts without fichas and offers to build them', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('link', { name: /Fichas/ }))
    expect(await screen.findByRole('heading', { name: 'Monte seu treino' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Montar meu treino' })).toHaveAttribute('href', '#/fichas/montar')
  })
})
