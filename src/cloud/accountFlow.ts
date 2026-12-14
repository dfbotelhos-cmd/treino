import Dexie from 'dexie'
import { create } from 'zustand'
import { accountDbName, db, openAccountDb, openLocalDb } from '../db/db'
import { needsOnboarding } from '../db/repos/plan'
import { clearChat } from '../features/help/chatStorage'
import { clearDraft, draftKey } from '../features/onboarding/draft'
import { useWorkoutStore } from '../store/workoutStore'
import { cloudEnabled } from './config'
import { loadCloud, type CloudApi, type CloudUser } from './cloud'
import { giveConsent, hasConsent } from './consent'
import { deleteLocalAccountData, importLegacy, legacyOffer, skipLegacy, type LegacySummary } from './legacy'
import { startSync, type SyncHandle } from './syncRunner'

export type Screen =
  | { kind: 'local' } // accounts off: the app runs on this device only
  | { kind: 'loading'; message?: string }
  | { kind: 'signedOut'; notice?: string }
  | { kind: 'legacy'; summary: LegacySummary }
  | { kind: 'consent' }
  | { kind: 'onboarding' } // first questions: workout and diet built from the answers
  | { kind: 'ready' }
  | { kind: 'error'; message: string }

interface AccountState {
  screen: Screen
  /** Account whose database is open (known before Firebase answers, on the fast path). */
  uid: string | null
  user: CloudUser | null
}

export const useAccount = create<AccountState>(() => ({
  screen: cloudEnabled ? { kind: 'loading' } : { kind: 'local' },
  uid: null,
  user: null,
}))

const LAST_UID_KEY = 'treino.lastUid'
const FIRST_SYNC_TIMEOUT_MS = 20_000

let cloud: CloudApi | null = null
let sync: SyncHandle | null = null
const set = (s: Partial<AccountState>) => useAccount.setState(s)

export function getCloud(): CloudApi {
  if (!cloud) throw new Error('Cloud not loaded')
  return cloud
}

/**
 * Starts accounts. If this device already entered, its account opens at once (even offline) and
 * Firebase only confirms the login in the background: no login screen on later opens.
 */
export async function startAccountFlow(opts: { enabled?: boolean; loader?: () => Promise<CloudApi> } = {}) {
  const { enabled = cloudEnabled, loader = loadCloud } = opts
  if (!enabled) return
  set({ screen: { kind: 'loading' } })
  const remembered = readLastUid()
  if (remembered && (await Dexie.exists(accountDbName(remembered)))) await enterAccount(remembered, { fast: true })
  try {
    cloud = await loader()
  } catch {
    if (!useAccount.getState().uid) {
      set({ screen: { kind: 'error', message: 'Não foi possível carregar o login. Verifique a internet e abra o app de novo.' } })
    }
    return
  }
  cloud.onUser((user) => void onUserChange(user))
}

async function onUserChange(user: CloudUser | null): Promise<void> {
  const { uid } = useAccount.getState()
  if (!user) {
    if (uid) await leaveAccount()
    // Keep a notice already on screen (e.g. "account deleted").
    else if (useAccount.getState().screen.kind !== 'signedOut') set({ screen: { kind: 'signedOut' } })
    return
  }
  set({ user })
  if (user.uid === uid) {
    ensureSync(uid)
    return
  }
  if (uid) await leaveAccount()
  await enterAccount(user.uid, { fast: false })
}

async function enterAccount(uid: string, { fast }: { fast: boolean }): Promise<void> {
  if (!fast) set({ screen: { kind: 'loading', message: 'Preparando sua conta…' } })
  const accountDb = await openAccountDb(uid)
  writeLastUid(uid)
  useWorkoutStore.setState({ session: null, loaded: false })
  set({ uid })
  if (!fast) {
    // First time on this device: bring the account's data before deciding what to show.
    ensureSync(uid)
    await firstSync()
  }
  set({ screen: await nextScreen(accountDb) })
}

async function firstSync(): Promise<void> {
  if (!sync) return
  const timeout = new Promise((resolve) => setTimeout(resolve, FIRST_SYNC_TIMEOUT_MS))
  await Promise.race([sync.syncNow().catch(() => {}), timeout])
}

function ensureSync(uid: string): void {
  if (sync || !cloud) return
  sync = startSync(db, cloud.remote(uid))
}

async function nextScreen(accountDb = db): Promise<Screen> {
  const summary = await legacyOffer(accountDb)
  if (summary) return { kind: 'legacy', summary }
  if (!(await hasConsent(accountDb))) return { kind: 'consent' }
  if (await needsOnboarding(accountDb)) return { kind: 'onboarding' }
  return { kind: 'ready' }
}

/** Closes the account on this device. Its database stays, so pending changes go up on the next login. */
async function leaveAccount(notice?: string): Promise<void> {
  sync?.stop()
  sync = null
  openLocalDb()
  clearLastUid()
  useWorkoutStore.setState({ session: null, loaded: false })
  window.location.hash = '#/'
  set({ uid: null, user: null, screen: { kind: 'signedOut', notice } })
}

// ---- Actions used by the screens ----

export async function chooseLegacy(take: boolean): Promise<void> {
  const { uid } = useAccount.getState()
  if (!uid) return
  if (take) await importLegacy(db, uid)
  else await skipLegacy(db)
  set({ screen: await nextScreen() })
}

export async function acceptConsent(): Promise<void> {
  await giveConsent(db)
  set({ screen: await nextScreen() })
}

/** The first questions were answered (plan in use) or skipped: open the app. */
export function finishOnboarding(): void {
  set({ screen: { kind: 'ready' } })
}

export async function signOutAccount(): Promise<void> {
  const { uid } = useAccount.getState()
  await getCloud().signOut()
  // The help chat stays on the device only while the account is in use here.
  if (uid) clearChat(uid)
  if (useAccount.getState().uid) await leaveAccount()
}

/**
 * Deletes the account for good: cloud data, the login, and this device's copy.
 * Call right after reauthPassword/reauthGoogle (Firebase requires a recent login).
 */
export async function deleteAccount(): Promise<void> {
  const { uid } = useAccount.getState()
  const api = getCloud()
  if (!uid) return
  sync?.stop()
  sync = null
  await api.remote(uid).deleteAll()
  await api.deleteCurrentUser()
  await leaveAccount('Sua conta e todos os seus dados foram apagados.')
  await deleteLocalAccountData(uid)
  clearDraft(draftKey(uid))
  clearChat(uid)
}

/** Reads the account again (the e-mail may have been confirmed meanwhile). */
export async function refreshUser(): Promise<CloudUser | null> {
  const user = await getCloud().reloadUser()
  if (user) set({ user })
  return user
}

function readLastUid(): string | null {
  try {
    return localStorage.getItem(LAST_UID_KEY)
  } catch {
    return null
  }
}
function writeLastUid(uid: string): void {
  try {
    localStorage.setItem(LAST_UID_KEY, uid)
  } catch {
    // Private mode: the login screen just shows up again next time.
  }
}
function clearLastUid(): void {
  try {
    localStorage.removeItem(LAST_UID_KEY)
  } catch {
    // ignore
  }
}

/**
 * Tests only: forget the module state. `keepDevice` simulates closing and reopening the app
 * (what the device remembers stays: databases and the last account).
 */
export function resetAccountFlowForTests({ keepDevice = false } = {}): void {
  sync?.stop()
  sync = null
  cloud = null
  openLocalDb()
  if (!keepDevice) clearLastUid()
  useAccount.setState({ screen: { kind: 'loading' }, uid: null, user: null })
}
