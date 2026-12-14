import { vi } from 'vitest'
import type { CloudApi, CloudUser } from '../cloud/cloud'
import { FakeRemote } from './fakeRemote'

/** A fake Firebase: one password ('certa'), users created on sign-up, a FakeRemote per account. */
export function mockCloud(initial: CloudUser | null = null) {
  const remotes = new Map<string, FakeRemote>()
  const remoteOf = (uid: string) => {
    if (!remotes.has(uid)) remotes.set(uid, new FakeRemote())
    return remotes.get(uid)!
  }
  let current = initial
  let listener: ((user: CloudUser | null) => void) | null = null
  const emit = (user: CloudUser | null) => {
    current = user
    listener?.(user)
  }
  const wrong = () => Promise.reject(Object.assign(new Error('bad'), { code: 'auth/invalid-credential' }))
  const user = (email: string): CloudUser => ({ uid: `u-${email}`, email, providers: ['password'], emailVerified: false })

  const api: CloudApi = {
    onUser(callback) {
      listener = callback
      queueMicrotask(() => callback(current))
      return () => {
        listener = null
      }
    },
    signUpEmail: vi.fn((email: string) => Promise.resolve(emit(user(email)))),
    signInEmail: vi.fn((email: string, password: string) =>
      password === 'certa' ? Promise.resolve(emit(user(email))) : wrong(),
    ),
    resetPassword: vi.fn(() => Promise.resolve()),
    signInGoogle: vi.fn(() => Promise.resolve(emit({ uid: 'g-1', email: 'g@exemplo.com', providers: ['google.com'], emailVerified: true }))),
    signOut: vi.fn(() => Promise.resolve(emit(null))),
    reauthPassword: vi.fn((password: string) => (password === 'certa' ? Promise.resolve() : wrong())),
    reauthGoogle: vi.fn(() => Promise.resolve()),
    deleteCurrentUser: vi.fn(() => Promise.resolve(emit(null))),
    remote: (uid: string) => remoteOf(uid),
    idToken: vi.fn(() => Promise.resolve('token-de-teste')),
    sendVerificationEmail: vi.fn(() => Promise.resolve()),
    reloadUser: vi.fn(() => Promise.resolve(current)),
  }
  return { api, remoteOf }
}
