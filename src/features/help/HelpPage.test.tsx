import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import HelpPage from './HelpPage'

describe('HelpPage', () => {
  it('opens quick answers about the app, without any chat', async () => {
    const user = userEvent.setup()
    const router = createMemoryRouter([{ path: '/ajuda', Component: HelpPage }], { initialEntries: ['/ajuda'] })
    render(<RouterProvider router={router} />)
    expect(screen.getByRole('button', { name: 'Ver o tour do app de novo' })).toBeInTheDocument()
    await user.click(screen.getByText('Funciona sem internet?'))
    expect(screen.getByText(/Sim, tudo/)).toBeVisible()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })
})
