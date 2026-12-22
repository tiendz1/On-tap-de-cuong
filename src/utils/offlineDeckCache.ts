import type { StudyDeck } from '../types';

const IDB_NAME = 'on_de_cuong_offline_cache_v1';
const IDB_VERSION = 1;
const IDB_STORE = 'kv';
const SNAPSHOT_KEY = 'cloud_decks_snapshot';
const LS_FALLBACK_KEY = 'on_de_cuong_cloud_cache_fallback_v1';
const LS_META_KEY = 'on_de_cuong_cloud_cache_meta_v1';

export interface OfflineDeckSnapshot {
  decks: StudyDeck[];
  syncedAt: string;
}

function openCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB không khả dụng trên trình duyệt này.'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Không thể mở IndexedDB.'));
  });
}

function isValidSnapshot(value: unknown): value is OfflineDeckSnapshot {
  if (!value || typeof value !== 'object') return false;
  const snap = value as Partial<OfflineDeckSnapshot>;
  return Array.isArray(snap.decks) && typeof snap.syncedAt === 'string';
}

function saveLightweightFallback(snapshot: OfflineDeckSnapshot): void {
  try {
    localStorage.setItem(
      LS_META_KEY,
      JSON.stringify({
        count: snapshot.decks.length,
        syncedAt: snapshot.syncedAt,
      })
    );
  } catch {
    // Ignore meta storage failure
  }
  try {
    const serialized = JSON.stringify(snapshot);
    // Only write to localStorage if comfortably under typical 5MB quota
    if (serialized.length < 3_500_000) {
      localStorage.setItem(LS_FALLBACK_KEY, serialized);
    }
  } catch {
    // Ignore localStorage quota exceeded; IndexedDB holds full payload
  }
}

function loadFallbackSnapshot(): OfflineDeckSnapshot | null {
  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (isValidSnapshot(parsed) && parsed.decks.length > 0) {
      return parsed;
    }
  } catch {
    // Ignore parse errors
  }
  return null;
}

/**
 * Persists all synced cloud decks locally in IndexedDB (supporting large decks
 * with embedded images/SVGs) plus a lightweight localStorage mirror.
 */
export async function saveCachedCloudDecks(decks: StudyDeck[]): Promise<string> {
  const syncedAt = new Date().toISOString();
  const snapshot: OfflineDeckSnapshot = { decks, syncedAt };

  saveLightweightFallback(snapshot);

  try {
    const db = await openCacheDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(snapshot, SNAPSHOT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Lỗi ghi bộ nhớ offline.'));
      tx.onabort = () => reject(tx.error || new Error('Ghi bộ nhớ offline bị hủy.'));
    });
    db.close();
  } catch {
    // Fallback already attempted above
  }

  return syncedAt;
}

/**
 * Loads previously synced cloud decks from IndexedDB (falling back to
 * localStorage if IndexedDB is unavailable or empty).
 */
export async function loadCachedCloudDecks(): Promise<OfflineDeckSnapshot | null> {
  try {
    const db = await openCacheDb();
    const result = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(SNAPSHOT_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Lỗi đọc bộ nhớ offline.'));
    });
    db.close();

    if (isValidSnapshot(result) && result.decks.length > 0) {
      return result;
    }
  } catch {
    // Fall through to localStorage fallback
  }

  return loadFallbackSnapshot();
}

export function formatOfflineSyncTime(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  });
}
