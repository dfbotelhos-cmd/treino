import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { UpdateBanner } from './UpdateBanner'

beforeEach(() => localStorage.clear())

describe('UpdateBanner', () => {
  it('says the app was updated once, after a new version loads', async () => {
    localStorage.setItem('treino.appVersion', '15/12/2026 · aaaaaaa')
    const user = userEvent.setup()
    const { unmount } = render(<UpdateBanner />)
    expect(screen.getByRole('status')).toHaveTextContent('App atualizado: versão dev.')
    await user.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    unmount()

    render(<UpdateBanner />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
