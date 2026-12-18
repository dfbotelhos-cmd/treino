import { beforeEach, describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useUpdate } from './reload'
import { UpdateBanner } from './UpdateBanner'

beforeEach(() => {
  localStorage.clear()
  useUpdate.setState({ waiting: false, offlineReady: false })
})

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

  it('says a new version waits for the workout to end', () => {
    render(<UpdateBanner />)
    act(() => useUpdate.setState({ waiting: true }))
    expect(screen.getByRole('status')).toHaveTextContent('Versão nova pronta. Ela entra quando o treino acabar.')
    expect(screen.getByRole('button', { name: 'Atualizar agora' })).toBeInTheDocument()
  })
})
