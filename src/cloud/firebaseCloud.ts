import { initializeApp } from 'firebase/app'
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth'
import {
  Timestamp,
  collection,
  doc,
  documentId,
  getDocsFromServer,
  initializeFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  writeBatch,
  type Firestore,
} from 'firebase/firestore'
import { firebaseConfig } from './config'
import type { CloudApi, CloudUser } from './cloud'
import type { OutgoingRecord, PullCursor, RemoteRecord, RemoteStore } from './sync'

export function createFirebaseCloud(): CloudApi {
  if (!firebaseConfig) throw new Error('Firebase is not configured')
  const app = initializeApp(firebaseConfig)
  const auth = getAuth(app)
  // Password-reset e-mails and Google screens in the phone's language (pt-BR).
  auth.useDeviceLanguage()
  // No offline cache in Firestore: the app's own database is the offline copy.
  const fs = initializeFirestore(app, { ignoreUndefinedProperties: true })
  const google = () => {
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    return provider
  }

  return {
    onUser: (callback) => onAuthStateChanged(auth, (u) => callback(u ? toCloudUser(u) : null)),
    signUpEmail: async (email, password) => void (await createUserWithEmailAndPassword(auth, email, password)),
    signInEmail: async (email, password) => void (await signInWithEmailAndPassword(auth, email, password)),
    resetPassword: (email) => sendPasswordResetEmail(auth, email),
    signInGoogle: async () => void (await signInWithPopup(auth, google())),
    signOut: () => signOut(auth),
    reauthPassword: async (password) => {
      const user = currentUser(auth)
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email ?? '', password))
    },
    reauthGoogle: async () => void (await reauthenticateWithPopup(currentUser(auth), google())),
    deleteCurrentUser: () => deleteUser(currentUser(auth)),
    remote: (uid) => firestoreRemote(fs, uid),
    idToken: () => currentUser(auth).getIdToken(),
    sendVerificationEmail: () => sendEmailVerification(currentUser(auth)),
    reloadUser: async () => {
      const user = auth.currentUser
      if (!user) return null
      await user.reload()
      // A new token carries the confirmed e-mail to the chat server.
      await user.getIdToken(true)
      return toCloudUser(user)
    },
  }
}

function toCloudUser(u: User): CloudUser {
  return { uid: u.uid, email: u.email, providers: u.providerData.map((p) => p.providerId), emailVerified: u.emailVerified }
}

function currentUser(auth: Auth): User {
  if (!auth.currentUser) throw new Error('Not signed in')
  return auth.currentUser
}

/** Cloud layout: users/{uid}/records/{table~id}. One collection, so one query fetches every change. */
function firestoreRemote(fs: Firestore, uid: string): RemoteStore {
  const records = collection(fs, 'users', uid, 'records')
  const docId = (key: string) => encodeURIComponent(key)
  const micros = (t: Timestamp) => t.seconds * 1_000_000 + Math.floor(t.nanoseconds / 1000)
  const fromMicros = (us: number) => new Timestamp(Math.floor(us / 1_000_000), (us % 1_000_000) * 1000)

  return {
    async push(list: OutgoingRecord[]) {
      const batch = writeBatch(fs)
      for (const r of list) {
        batch.set(doc(records, docId(r.key)), {
          table: r.table,
          pk: r.pk,
          data: r.data,
          clientAt: r.clientAt,
          updatedAt: serverTimestamp(),
        })
      }
      await withTimeout(batch.commit(), 30_000)
    },

    async pull(after: PullCursor | null, max: number): Promise<RemoteRecord[]> {
      const order = [orderBy('updatedAt'), orderBy(documentId())] as const
      const q = after
        ? query(records, ...order, startAfter(fromMicros(after.at), docId(after.key)), limit(max))
        : query(records, ...order, limit(max))
      // From the server only: offline this fails instead of answering "nothing new".
      const snap = await getDocsFromServer(q)
      return snap.docs.map((d) => {
        const v = d.data()
        return {
          key: decodeURIComponent(d.id),
          table: String(v.table),
          pk: v.pk as string | number,
          data: typeof v.data === 'string' ? v.data : null,
          clientAt: Number(v.clientAt),
          updatedAt: micros(v.updatedAt as Timestamp),
        }
      })
    },

    async deleteAll() {
      for (;;) {
        const snap = await getDocsFromServer(query(records, limit(400)))
        if (snap.empty) return
        const batch = writeBatch(fs)
        snap.docs.forEach((d) => batch.delete(d.ref))
        await batch.commit()
      }
    },
  }
}

/** Offline, a Firestore write waits forever; give up after a while (the queue keeps the change). */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error: unknown) => {
        clearTimeout(timer)
        reject(error instanceof Error ? error : new Error(String(error)))
      },
    )
  })
}
