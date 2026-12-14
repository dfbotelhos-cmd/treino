import type { RemoteStore } from './sync'

export interface CloudUser {
  uid: string
  email: string | null
  /** 'password' (e-mail) and/or 'google.com'. */
  providers: string[]
  /** Google accounts always are; e-mail accounts after the confirmation link. The help chat needs it. */
  emailVerified: boolean
}

/** Everything the app needs from Firebase, behind one small interface (mocked in tests). */
export interface CloudApi {
  /** Called with the saved user right away (also offline), then on every change. */
  onUser(callback: (user: CloudUser | null) => void): () => void
  signUpEmail(email: string, password: string): Promise<void>
  signInEmail(email: string, password: string): Promise<void>
  resetPassword(email: string): Promise<void>
  signInGoogle(): Promise<void>
  signOut(): Promise<void>
  /** Deleting an account needs a fresh login: confirm with the password or with Google. */
  reauthPassword(password: string): Promise<void>
  reauthGoogle(): Promise<void>
  deleteCurrentUser(): Promise<void>
  remote(uid: string): RemoteStore
  /** Proof of login for the help chat server (Firebase renews it when it expires). */
  idToken(): Promise<string>
  sendVerificationEmail(): Promise<void>
  /** Reads the account again (e.g. after the e-mail was confirmed in another app). */
  reloadUser(): Promise<CloudUser | null>
}

let loading: Promise<CloudApi> | null = null

/** Firebase is big: it is downloaded only when needed (the PWA keeps it for offline). */
export function loadCloud(): Promise<CloudApi> {
  loading ??= import('./firebaseCloud').then((m) => m.createFirebaseCloud())
  return loading
}
