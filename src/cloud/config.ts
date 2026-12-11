import type { FirebaseOptions } from 'firebase/app'

/**
 * Web config of the Firebase project (Project settings → Your apps → Web app).
 * Not a secret: every web app ships it. What protects the data is the Firestore rules
 * (each account only reaches its own records) and the list of authorized domains.
 * null = accounts are off and the app works only on this device, as before.
 */
export const firebaseConfig: FirebaseOptions | null = {
  apiKey: 'AIzaSyDFp8WyFqpRe8JohXcCxIg6mvnSBpe6a28',
  authDomain: 'treino-app-91912.firebaseapp.com',
  projectId: 'treino-app-91912',
  storageBucket: 'treino-app-91912.firebasestorage.app',
  messagingSenderId: '173728226267',
  appId: '1:173728226267:web:e4fd2005ae09db0f82e5fe',
}

export const cloudEnabled: boolean = firebaseConfig !== null
