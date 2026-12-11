import type { FirebaseOptions } from 'firebase/app'

/**
 * Web config of the Firebase project (Project settings → Your apps → Web app).
 * Not a secret: every web app ships it. What protects the data is the Firestore rules
 * (each account only reaches its own records) and the list of authorized domains.
 * null = accounts are off and the app works only on this device, as before.
 */
export const firebaseConfig: FirebaseOptions | null = null

export const cloudEnabled: boolean = firebaseConfig !== null
