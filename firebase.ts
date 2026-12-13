/// <reference types="vite/client" />
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  connectAuthEmulator,
  type Auth,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || undefined,
};

const authEmulatorUrl = import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL?.trim() || '';

export const isFirebaseConfigured: boolean = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    (firebaseConfig.authDomain || authEmulatorUrl)
);

let firebaseApp: FirebaseApp | null = null;
let auth: Auth | null = null;
let googleProvider: GoogleAuthProvider | null = null;
let emulatorConnected = false;

if (isFirebaseConfigured) {
  try {
    firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(firebaseApp);

    if (authEmulatorUrl && !emulatorConnected) {
      try {
        connectAuthEmulator(auth, authEmulatorUrl, { disableWarnings: true });
        emulatorConnected = true;
      } catch (emulatorError) {
        console.warn('Firebase Auth emulator already connected or unavailable:', emulatorError);
      }
    }

    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
  } catch (error) {
    console.error('Failed to initialize Firebase client SDK:', error);
    firebaseApp = null;
    auth = null;
    googleProvider = null;
  }
}

export { firebaseApp, auth, googleProvider };
