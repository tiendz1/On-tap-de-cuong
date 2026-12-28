import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type {
  HomeworkAttachment,
  HomeworkItem,
  HomeworkPriority,
  HomeworkTaskItem,
} from '../types';
import { db, isFirebaseConfigured } from './firebase';

const HOMEWORKS_COLLECTION = 'homeworks';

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

function normalizePriority(value: unknown): HomeworkPriority {
  if (value === 'high' || value === 'low') return value;
  return 'normal';
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeTasks(tasks: HomeworkTaskItem[]): HomeworkTaskItem[] {
  return tasks
    .map((t, idx) => ({
      id: (t.id || `t-${idx + 1}`).trim().slice(0, 64),
      text: (t.text || '').trim().slice(0, 240),
      ...(t.required !== undefined ? { required: Boolean(t.required) } : {}),
    }))
    .filter((t) => t.text.length > 0)
    .slice(0, 30);
}

function sanitizeAttachments(attachments?: HomeworkAttachment[]): HomeworkAttachment[] | undefined {
  if (!Array.isArray(attachments) || attachments.length === 0) return undefined;
  const clean = attachments
    .map((a) => ({
      label: (a.label || '').trim().slice(0, 120),
      url: (a.url || '').trim().slice(0, 500),
    }))
    .filter((a) => a.label.length > 0 && isSafeHttpUrl(a.url))
    .slice(0, 10);
  return clean.length > 0 ? clean : undefined;
}

function buildCloudPayload(
  item: HomeworkItem,
  adminUser: User,
  isUpdate: boolean
): Record<string, unknown> {
  const now = new Date().toISOString();
  const payload: Record<string, unknown> = {
    id: item.id.slice(0, 128),
    title: item.title.trim().slice(0, 160) || 'Bài tập mới',
    subject: (item.subject || 'Tổng hợp').trim().slice(0, 80),
    dueAt: item.dueAt,
    priority: normalizePriority(item.priority),
    tasks: sanitizeTasks(item.tasks),
    createdAt: isUpdate ? item.createdAt || now : now,
    updatedAt: now,
  };

  if (item.description && item.description.trim()) {
    payload.description = item.description.trim().slice(0, 4000);
  }
  const cleanAttachments = sanitizeAttachments(item.attachments);
  if (cleanAttachments) {
    payload.attachments = cleanAttachments;
  }
  if (item.linkedDeckId && item.linkedDeckId.trim()) {
    payload.linkedDeckId = item.linkedDeckId.trim().slice(0, 128);
  }

  if (!isUpdate) {
    payload.createdByUid = adminUser.uid;
  } else if (item.createdByUid) {
    payload.createdByUid = item.createdByUid;
  }

  return stripUndefined(payload);
}

function mapFirestoreHomeworkDoc(d: QueryDocumentSnapshot): HomeworkItem {
  const raw = d.data() as Partial<HomeworkItem>;
  const tasks: HomeworkTaskItem[] = Array.isArray(raw.tasks)
    ? raw.tasks
        .filter((t): t is HomeworkTaskItem => Boolean(t && typeof t.text === 'string' && t.text.trim()))
        .map((t, idx) => ({
          id: typeof t.id === 'string' && t.id.trim() ? t.id : `t-${idx + 1}`,
          text: t.text.trim(),
          ...(t.required !== undefined ? { required: Boolean(t.required) } : {}),
        }))
    : [];

  const attachments: HomeworkAttachment[] | undefined = Array.isArray(raw.attachments)
    ? raw.attachments
        .filter(
          (a): a is HomeworkAttachment =>
            Boolean(a && typeof a.label === 'string' && typeof a.url === 'string' && isSafeHttpUrl(a.url))
        )
        .map((a) => ({ label: a.label.trim(), url: a.url.trim() }))
    : undefined;

  return {
    id: d.id,
    title: raw.title || 'Bài tập chưa đặt tên',
    subject: raw.subject || 'Tổng hợp',
    description: typeof raw.description === 'string' ? raw.description : undefined,
    dueAt: typeof raw.dueAt === 'string' ? raw.dueAt : new Date().toISOString(),
    priority: normalizePriority(raw.priority),
    tasks,
    attachments: attachments && attachments.length > 0 ? attachments : undefined,
    linkedDeckId: typeof raw.linkedDeckId === 'string' ? raw.linkedDeckId : undefined,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    createdByUid: raw.createdByUid,
    createdByEmail: raw.createdByEmail,
  };
}

export function subscribeCloudHomeworks(
  onData: (items: HomeworkItem[], meta: { fromCache: boolean }) => void,
  onError: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  const q = query(collection(db, HOMEWORKS_COLLECTION), orderBy('dueAt', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map(mapFirestoreHomeworkDoc);
      onData(items, { fromCache: snapshot.metadata.fromCache });
    },
    (error) => {
      onError(error instanceof Error ? error : new Error('Không thể tải danh sách bài tập từ Firestore.'));
    }
  );
}

export async function saveHomeworkToCloud(
  item: HomeworkItem,
  adminUser: User,
  isUpdate = false
): Promise<void> {
  if (!db) {
    throw new Error('Firebase chưa được cấu hình.');
  }
  const payload = buildCloudPayload(item, adminUser, isUpdate);
  await setDoc(doc(db, HOMEWORKS_COLLECTION, item.id), payload);
}

export async function deleteHomeworkFromCloud(id: string): Promise<void> {
  if (!db) {
    throw new Error('Firebase chưa được cấu hình.');
  }
  await deleteDoc(doc(db, HOMEWORKS_COLLECTION, id));
}
