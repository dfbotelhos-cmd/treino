import { describe, expect, it } from 'vitest'
import { authErrorMessage, isUserCancel } from './authErrors'
import { syncText } from './syncText'

describe('login error messages', () => {
  it('translates Firebase codes', () => {
    expect(authErrorMessage({ code: 'auth/email-already-in-use' })).toMatch(/Já existe uma conta/)
    expect(authErrorMessage({ code: 'auth/weak-password' })).toBe('A senha precisa de pelo menos 6 caracteres.')
    expect(authErrorMessage({ code: 'auth/unauthorized-domain' })).toMatch(/autorizado no Firebase/)
  })

  it('falls back to a generic message', () => {
    expect(authErrorMessage(new Error('x'))).toBe('Algo deu errado. Tente de novo.')
    expect(authErrorMessage(null)).toBe('Algo deu errado. Tente de novo.')
  })

  it('closing the Google window is not an error', () => {
    expect(isUserCancel({ code: 'auth/popup-closed-by-user' })).toBe(true)
    expect(isUserCancel({ code: 'auth/invalid-credential' })).toBe(false)
  })
})

describe('sync status line', () => {
  it('says when everything is in the cloud', () => {
    expect(syncText({ state: 'idle', lastSyncAt: new Date(2026, 11, 11, 7, 5).getTime() }, 0)).toBe(
      '✓ Tudo salvo na nuvem (07:05).',
    )
  })

  it('counts what is waiting', () => {
    expect(syncText({ state: 'offline' }, 3)).toBe('Sem internet. 3 alterações aguardando envio.')
    expect(syncText({ state: 'offline' }, 0)).toBe('Sem internet. Tudo salvo neste aparelho.')
    expect(syncText({ state: 'idle' }, 1)).toBe('1 alteração aguardando envio.')
    expect(syncText({ state: 'error' }, 0)).toBe('! Não deu para falar com a nuvem agora.')
  })
})
