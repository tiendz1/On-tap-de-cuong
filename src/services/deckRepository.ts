import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getDocsFromServer,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type { StudyDeck } from '../types';
import { db, isFirebaseConfigured } from './firebase';

const DECKS_COLLECTION = 'decks';

/**
 * Strips client-only or undefined fields recursively before writing to Firestore,
 * matching strict Firestore Security Rules schema validation.
 */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function buildCloudPayload(deck: StudyDeck, adminUser: User, isUpdate: boolean): Record<string, unknown> {
  const now = new Date().toISOString();
  const payload: Record<string, unknown> = {
    id: deck.id.slice(0, 128),
    title: deck.title.trim().slice(0, 200) || 'Đề cương mới',
    subject: (deck.subject || 'Tổng hợp').trim().slice(0, 100),
    createdAt: deck.createdAt || now,
    updatedAt: now,
    mcq: deck.mcq.slice(0, 300),
    trueFalse: deck.trueFalse.slice(0, 100),
    shortAnswer: deck.shortAnswer.slice(0, 200),
    essay: deck.essay.slice(0, 50),
    flashcards: deck.flashcards.slice(0, 400),
  };

  // Set createdByUid on create; preserve immutably on update (omit createdByEmail for privacy on public collection)
  if (!isUpdate) {
    payload.createdByUid = adminUser.uid;
  } else if (deck.createdByUid) {
    payload.createdByUid = deck.createdByUid;
  }

  if (deck.institution) payload.institution = deck.institution.slice(0, 200);
  if (deck.scope) payload.scope = deck.scope.slice(0, 500);
  if (deck.summaryNotes) payload.summaryNotes = deck.summaryNotes.slice(0, 100000);

  return stripUndefined(payload);
}

function mapFirestoreDeckDoc(d: QueryDocumentSnapshot): StudyDeck {
  const raw = d.data() as Partial<StudyDeck>;
  return {
    id: d.id,
    title: raw.title || 'Đề cương không tên',
    subject: raw.subject || 'Tổng hợp',
    institution: raw.institution,
    scope: raw.scope,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
    createdByUid: raw.createdByUid,
    createdByEmail: raw.createdByEmail,
    mcq: Array.isArray(raw.mcq) ? raw.mcq : [],
    trueFalse: Array.isArray(raw.trueFalse) ? raw.trueFalse : [],
    shortAnswer: Array.isArray(raw.shortAnswer) ? raw.shortAnswer : [],
    essay: Array.isArray(raw.essay) ? raw.essay : [],
    flashcards: Array.isArray(raw.flashcards) ? raw.flashcards : [],
    summaryNotes: raw.summaryNotes,
  };
}

/**
 * Subscribes in realtime to the shared `decks` collection in Firestore.
 * Anyone (unauthenticated or signed in) receives updates immediately.
 */
export function subscribeCloudDecks(
  onData: (decks: StudyDeck[], meta: { fromCache: boolean }) => void,
  onError: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  const q = query(collection(db, DECKS_COLLECTION), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const decks = snapshot.docs.map(mapFirestoreDeckDoc);
      onData(decks, { fromCache: snapshot.metadata.fromCache });
    },
    (error) => {
      onError(error instanceof Error ? error : new Error('Không thể tải danh sách đề từ Firestore.'));
    }
  );
}

/**
 * Explicitly fetches all decks from Firestore server (with cache fallback)
 * so the user can refresh and save the entire library for offline study.
 */
export async function fetchAllCloudDecks(): Promise<StudyDeck[]> {
  if (!isFirebaseConfigured || !db) {
    return [];
  }
  const q = query(collection(db, DECKS_COLLECTION), orderBy('updatedAt', 'desc'));
  try {
    const snap = await getDocsFromServer(q);
    return snap.docs.map(mapFirestoreDeckDoc);
  } catch {
    const snap = await getDocs(q);
    return snap.docs.map(mapFirestoreDeckDoc);
  }
}

export async function saveDeckToCloud(
  deck: StudyDeck,
  adminUser: User,
  isUpdate = false
): Promise<void> {
  if (!db) {
    throw new Error('Firebase chưa được cấu hình.');
  }
  const payload = buildCloudPayload(deck, adminUser, isUpdate);
  await setDoc(doc(db, DECKS_COLLECTION, deck.id), payload);
}

export async function deleteDeckFromCloud(deckId: string): Promise<void> {
  if (!db) {
    throw new Error('Firebase chưa được cấu hình.');
  }
  await deleteDoc(doc(db, DECKS_COLLECTION, deckId));
}
