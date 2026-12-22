import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  try {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    db = getFirestore(app);
  }
}

export { app, auth, db };

export function subscribeAuthState(callback: (user: User | null) => void): () => void {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInAdminWithGoogle(): Promise<User> {
  if (!auth) {
    throw new Error('Firebase chưa được cấu hình. Vui lòng thiết lập biến môi trường VITE_FIREBASE_*.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signInAdminWithEmail(email: string, password: string): Promise<User> {
  if (!auth) {
    throw new Error('Firebase chưa được cấu hình. Vui lòng thiết lập biến môi trường VITE_FIREBASE_*.');
  }
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function signOutAdmin(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

/**
 * Verifies whether the signed-in Firebase user is registered in Firestore `admins/{uid}`
 * or `admins/{verifiedEmail}` (matching Firestore Security Rules).
 */
export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !db) return false;

  // Check admins/{uid} first (works for both Email/Password and Google Auth)
  try {
    const byUid = await getDoc(doc(db, 'admins', user.uid));
    if (byUid.exists()) return true;
  } catch {
    // Ignore permission error if not present
  }

  // Check admins/{email} when email is verified (e.g. Google Sign-In)
  if (user.email && user.emailVerified) {
    try {
      const byEmail = await getDoc(doc(db, 'admins', user.email.toLowerCase()));
      if (byEmail.exists()) return true;
    } catch {
      // Ignore permission error
    }
    if (user.email !== user.email.toLowerCase()) {
      try {
        const byExactEmail = await getDoc(doc(db, 'admins', user.email));
        if (byExactEmail.exists()) return true;
      } catch {
        // Ignore
      }
    }
  }

  return false;
}
