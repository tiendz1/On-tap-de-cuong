import type {
  HomeworkAttachment,
  HomeworkItem,
  HomeworkPriority,
  HomeworkTaskItem,
  HomeworkTodoState,
  StudyDeck,
} from '../types';

export type HomeworkGroupKey = 'overdue' | 'today' | 'upcoming' | 'done';

export interface HomeworkDraft {
  title: string;
  subject: string;
  dueDate: string; // YYYY-MM-DD (local)
  dueTime: string; // HH:MM (local)
  priority: HomeworkPriority;
  description: string;
  tasks: HomeworkTaskItem[];
  attachments: HomeworkAttachment[];
  linkedDeckId: string;
}

export interface ParsedTemplateResult {
  draft: HomeworkDraft;
  errors: string[];
  warnings: string[];
}

export interface EffectiveTodoTask {
  key: string; // `${homeworkId}:${taskId}`
  homeworkId: string;
  taskId: string;
  text: string;
  done: boolean;
  completedAt?: string;
}

export interface HomeworkComputedItem {
  homework: HomeworkItem;
  effectiveTasks: EffectiveTodoTask[];
  doneTasks: number;
  totalTasks: number;
  progressPct: number;
  isComplete: boolean;
  deadlineInfo: DeadlineDisplayInfo;
  group: HomeworkGroupKey;
}

export interface DeadlineDisplayInfo {
  label: string; // e.g. "21:00 · 30/12"
  relative: string; // e.g. "Còn 5 giờ", "Quá hạn 1 ngày"
  bucket: 'overdue' | 'today' | 'upcoming';
  isOverdue: boolean;
  isToday: boolean;
}

export interface HomeworkTodoSummary {
  items: HomeworkComputedItem[];
  byId: Record<string, HomeworkComputedItem>;
  totalHomeworkTasks: number;
  doneHomeworkTasks: number;
  remainingHomeworkTasks: number;
  unfinishedHomeworksCount: number;
  overdueHomeworksCount: number;
  todayHomeworksCount: number;
  totalAllTasks: number; // includes personal todos
  doneAllTasks: number;
  progressPct: number;
  nextDueItem: HomeworkComputedItem | null;
}

export const SUBJECT_SUGGESTIONS = [
  'Toán',
  'Ngữ văn',
  'Tiếng Anh',
  'Vật lí',
  'Hóa học',
  'Sinh học',
  'Lịch sử',
  'Tin học',
  'GDQPAN',
  'TNHN',
  'GDDP',
];

export const HOMEWORK_TEMPLATE_TEXT = `Môn: Toán
Tiêu đề: Ôn tập đạo hàm chương 2
Hạn: 2026-12-30 21:00
Ưu tiên: cao
Yêu cầu: Làm ra vở, chụp ảnh nộp trước giờ học.
Việc cần làm:
- Làm câu 1 đến 15 phần Trắc nghiệm
- Giải 3 bài Tự luận cuối trang
- Xem lại công thức quy tắc chuỗi
Link: Tài liệu | https://example.com/tai-lieu`;

export function makeTaskKey(homeworkId: string, taskId: string): string {
  return `${homeworkId}:${taskId}`;
}

export function createHomeworkId(): string {
  return `hw-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createTaskId(index?: number): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return index !== undefined ? `t${index + 1}-${rand}` : `t-${Date.now().toString(36)}-${rand}`;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toLocalDateInput(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function toLocalTimeInput(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function combineLocalDateTimeToIso(dueDate: string, dueTime: string): string | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dueDate.trim());
  const timeMatch = /^(\d{2}):(\d{2})$/.exec((dueTime || '21:00').trim());
  if (!dateMatch || !timeMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    return null;
  }

  const dt = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return null;
  }
  return dt.toISOString();
}

export function createEmptyDraft(now: Date = new Date()): HomeworkDraft {
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return {
    title: '',
    subject: 'Toán',
    dueDate: toLocalDateInput(tomorrow),
    dueTime: '21:00',
    priority: 'normal',
    description: '',
    tasks: [{ id: createTaskId(0), text: '' }],
    attachments: [],
    linkedDeckId: '',
  };
}

export function homeworkToDraft(item: HomeworkItem): HomeworkDraft {
  const dt = new Date(item.dueAt);
  const valid = !Number.isNaN(dt.getTime());
  return {
    title: item.title,
    subject: item.subject,
    dueDate: valid ? toLocalDateInput(dt) : toLocalDateInput(new Date()),
    dueTime: valid ? toLocalTimeInput(dt) : '21:00',
    priority: item.priority,
    description: item.description || '',
    tasks:
      item.tasks.length > 0
        ? item.tasks.map((t) => ({ ...t }))
        : [{ id: createTaskId(0), text: '' }],
    attachments: item.attachments ? item.attachments.map((a) => ({ ...a })) : [],
    linkedDeckId: item.linkedDeckId || '',
  };
}

function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function parsePriorityValue(raw: string): HomeworkPriority | null {
  const norm = stripDiacritics(raw);
  if (!norm) return 'normal';
  if (['cao', 'high', 'khan', 'gap', 'quan trong', 'urgent', '1'].includes(norm)) return 'high';
  if (['binh thuong', 'trung binh', 'normal', 'medium', 'vua', '2'].includes(norm)) return 'normal';
  if (['thap', 'low', 'nhe', 'tuy chon', '3'].includes(norm)) return 'low';
  return null;
}

function parseDeadlineValue(raw: string): { dueDate: string; dueTime: string } | null {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return null;

  // Format: YYYY-MM-DD [HH:MM]
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?$/.exec(cleaned);
  if (m) {
    const dueDate = `${m[1]}-${pad2(Number(m[2]))}-${pad2(Number(m[3]))}`;
    const dueTime = m[4] ? `${pad2(Number(m[4]))}:${m[5]}` : '21:00';
    return combineLocalDateTimeToIso(dueDate, dueTime) ? { dueDate, dueTime } : null;
  }

  // Format: DD/MM/YYYY [HH:MM] or DD-MM-YYYY [HH:MM]
  m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/.exec(cleaned);
  if (m) {
    const dueDate = `${m[3]}-${pad2(Number(m[2]))}-${pad2(Number(m[1]))}`;
    const dueTime = m[4] ? `${pad2(Number(m[4]))}:${m[5]}` : '21:00';
    return combineLocalDateTimeToIso(dueDate, dueTime) ? { dueDate, dueTime } : null;
  }

  // Format: HH:MM DD/MM/YYYY
  m = /^(\d{1,2}):(\d{2})\s+(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(cleaned);
  if (m) {
    const dueDate = `${m[5]}-${pad2(Number(m[4]))}-${pad2(Number(m[3]))}`;
    const dueTime = `${pad2(Number(m[1]))}:${m[2]}`;
    return combineLocalDateTimeToIso(dueDate, dueTime) ? { dueDate, dueTime } : null;
  }

  return null;
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function parseHomeworkTemplate(
  rawText: string,
  decks: StudyDeck[] = []
): ParsedTemplateResult {
  const draft = createEmptyDraft();
  draft.tasks = [];
  const errors: string[] = [];
  const warnings: string[] = [];

  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  let section: 'none' | 'description' | 'tasks' | 'links' = 'none';
  let foundDeadline = false;
  const descLines: string[] = [];

  const flushDescription = () => {
    draft.description = descLines.join('\n').trim();
  };

  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i];
    const line = rawLine.trim();
    if (!line) {
      if (section === 'description' && descLines.length > 0) descLines.push('');
      continue;
    }

    const kvMatch = /^([^:]{1,32}):\s*(.*)$/.exec(line);
    const isBullet = /^[-*•]\s+/.test(line) || /^\d+[.)]\s+/.test(line);

    if (kvMatch && !isBullet && !/^https?$/i.test(kvMatch[1].trim())) {
      const keyNorm = stripDiacritics(kvMatch[1]);
      const val = kvMatch[2].trim();

      if (['mon', 'mon hoc', 'subject'].includes(keyNorm)) {
        draft.subject = val;
        section = 'none';
        continue;
      }
      if (['tieu de', 'ten bai', 'bai tap', 'title'].includes(keyNorm)) {
        draft.title = val;
        section = 'none';
        continue;
      }
      if (['han', 'han nop', 'deadline', 'due'].includes(keyNorm)) {
        const parsed = parseDeadlineValue(val);
        if (parsed) {
          draft.dueDate = parsed.dueDate;
          draft.dueTime = parsed.dueTime;
          foundDeadline = true;
        } else {
          errors.push(`Dòng ${i + 1}: Hạn nộp "${val}" sai định dạng (dùng YYYY-MM-DD HH:MM hoặc DD/MM/YYYY HH:MM).`);
        }
        section = 'none';
        continue;
      }
      if (['uu tien', 'muc do', 'priority'].includes(keyNorm)) {
        const p = parsePriorityValue(val);
        if (p) {
          draft.priority = p;
        } else {
          warnings.push(`Dòng ${i + 1}: Không nhận ra mức ưu tiên "${val}", dùng "Bình thường".`);
        }
        section = 'none';
        continue;
      }
      if (['yeu cau', 'ghi chu', 'noi dung', 'mo ta', 'description', 'note'].includes(keyNorm)) {
        section = 'description';
        if (val) descLines.push(val);
        continue;
      }
      if (['de lien ket', 'bo de', 'de cuong', 'deck'].includes(keyNorm)) {
        section = 'none';
        if (val && !['khong', 'none', '-', '(tuy chon)'].includes(stripDiacritics(val))) {
          const valNorm = stripDiacritics(val);
          const matchDeck = decks.find(
            (d) => d.id === val || stripDiacritics(d.title).includes(valNorm)
          );
          if (matchDeck) {
            draft.linkedDeckId = matchDeck.id;
          } else {
            warnings.push(`Dòng ${i + 1}: Không tìm thấy bộ đề "${val}".`);
          }
        }
        continue;
      }
      if (['viec can lam', 'checklist', 'todo', 'dau viec', 'nhiem vu', 'tasks'].includes(keyNorm)) {
        section = 'tasks';
        if (val) {
          draft.tasks.push({ id: createTaskId(draft.tasks.length), text: val });
        }
        continue;
      }
      if (['link', 'lien ket', 'tai lieu', 'dinh kem', 'links', 'attachment'].includes(keyNorm)) {
        section = 'links';
        if (val) {
          const parts = val.split('|').map((s) => s.trim());
          const url = parts.length >= 2 ? parts.slice(1).join('|').trim() : parts[0];
          const label = parts.length >= 2 ? parts[0] : 'Tài liệu đính kèm';
          if (isSafeHttpUrl(url)) {
            draft.attachments.push({ label, url });
          } else {
            warnings.push(`Dòng ${i + 1}: Link "${val}" chưa hợp lệ (cần https:// hoặc http://).`);
          }
        }
        continue;
      }
    }

    if (section === 'tasks' || (isBullet && section !== 'description' && section !== 'links')) {
      const taskText = line.replace(/^([-*•]|\d+[.)])\s+/, '').trim();
      if (taskText) {
        draft.tasks.push({ id: createTaskId(draft.tasks.length), text: taskText });
      }
      continue;
    }

    if (section === 'links') {
      const linkLine = line.replace(/^[-*•]\s+/, '').trim();
      const parts = linkLine.split('|').map((s) => s.trim());
      const url = parts.length >= 2 ? parts.slice(1).join('|').trim() : parts[0];
      const label = parts.length >= 2 ? parts[0] : 'Tài liệu đính kèm';
      if (isSafeHttpUrl(url)) {
        draft.attachments.push({ label, url });
      } else {
        warnings.push(`Dòng ${i + 1}: Link "${linkLine}" chưa hợp lệ.`);
      }
      continue;
    }

    if (section === 'description') {
      descLines.push(line);
      continue;
    }

    // Fallback: unlabeled lines become description notes
    descLines.push(line);
  }

  flushDescription();

  if (!draft.subject.trim()) {
    errors.push('Thiếu trường "Môn:".');
  }
  if (!draft.title.trim()) {
    errors.push('Thiếu trường "Tiêu đề:".');
  }
  if (!foundDeadline) {
    errors.push('Thiếu hoặc sai trường "Hạn:" (ví dụ: 2026-12-30 21:00).');
  }
  if (draft.tasks.length === 0) {
    warnings.push('Chưa có "Việc cần làm:", Todo list sẽ tự tạo 1 mục từ tiêu đề.');
  }
  if (draft.tasks.length > 30) {
    draft.tasks = draft.tasks.slice(0, 30);
    warnings.push('Tối đa 30 đầu việc con, các dòng thừa đã được cắt bớt.');
  }

  return { draft, errors, warnings };
}

export function formatHomeworkDeadline(
  iso: string,
  nowMs: number = Date.now()
): DeadlineDisplayInfo {
  const due = new Date(iso);
  if (Number.isNaN(due.getTime())) {
    return {
      label: 'Chưa rõ hạn',
      relative: '',
      bucket: 'upcoming',
      isOverdue: false,
      isToday: false,
    };
  }

  const now = new Date(nowMs);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const endOfToday = startOfToday + 24 * 60 * 60 * 1000 - 1;
  const dueMs = due.getTime();
  const diffMs = dueMs - nowMs;

  const isOverdue = diffMs < 0;
  const isToday = !isOverdue && dueMs >= startOfToday && dueMs <= endOfToday;

  const dayStr = `${pad2(due.getDate())}/${pad2(due.getMonth() + 1)}`;
  const timeStr = `${pad2(due.getHours())}:${pad2(due.getMinutes())}`;
  const label = isToday ? `Hôm nay · ${timeStr}` : `${timeStr} · ${dayStr}`;

  const absMin = Math.max(1, Math.round(Math.abs(diffMs) / 60000));
  const absHours = Math.round(absMin / 60);
  const absDays = Math.floor(Math.abs(diffMs) / (24 * 60 * 60 * 1000));

  let relative = '';
  if (isOverdue) {
    if (absMin < 60) relative = `Quá hạn ${absMin} phút`;
    else if (absHours < 24) relative = `Quá hạn ${absHours} giờ`;
    else relative = `Quá hạn ${absDays || 1} ngày`;
  } else {
    if (absMin < 60) relative = `Còn ${absMin} phút`;
    else if (absHours < 24) relative = `Còn ${absHours} giờ`;
    else relative = `Còn ${absDays} ngày`;
  }

  const bucket: 'overdue' | 'today' | 'upcoming' = isOverdue
    ? 'overdue'
    : isToday
    ? 'today'
    : 'upcoming';

  return { label, relative, bucket, isOverdue, isToday };
}

export function syncHomeworkTodoSummary(
  homeworks: HomeworkItem[],
  state: HomeworkTodoState,
  nowMs: number = Date.now()
): HomeworkTodoSummary {
  const completedMap = state.completedTaskKeys || {};
  const byId: Record<string, HomeworkComputedItem> = {};

  let totalHomeworkTasks = 0;
  let doneHomeworkTasks = 0;
  let unfinishedHomeworksCount = 0;
  let overdueHomeworksCount = 0;
  let todayHomeworksCount = 0;

  const items: HomeworkComputedItem[] = homeworks
    .slice()
    .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime())
    .map((hw) => {
      const sourceTasks: HomeworkTaskItem[] =
        hw.tasks.length > 0 ? hw.tasks : [{ id: '__main__', text: hw.title }];

      const effectiveTasks: EffectiveTodoTask[] = sourceTasks.map((t) => {
        const key = makeTaskKey(hw.id, t.id);
        const completedAt = completedMap[key];
        return {
          key,
          homeworkId: hw.id,
          taskId: t.id,
          text: t.text,
          done: Boolean(completedAt),
          completedAt,
        };
      });

      const totalTasks = effectiveTasks.length;
      const doneTasks = effectiveTasks.filter((t) => t.done).length;
      const isComplete = totalTasks > 0 && doneTasks === totalTasks;
      const progressPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
      const deadlineInfo = formatHomeworkDeadline(hw.dueAt, nowMs);
      const group: HomeworkGroupKey = isComplete ? 'done' : deadlineInfo.bucket;

      totalHomeworkTasks += totalTasks;
      doneHomeworkTasks += doneTasks;
      if (!isComplete) {
        unfinishedHomeworksCount += 1;
        if (deadlineInfo.isOverdue) overdueHomeworksCount += 1;
        if (deadlineInfo.isToday) todayHomeworksCount += 1;
      }

      const computed: HomeworkComputedItem = {
        homework: hw,
        effectiveTasks,
        doneTasks,
        totalTasks,
        progressPct,
        isComplete,
        deadlineInfo,
        group,
      };
      byId[hw.id] = computed;
      return computed;
    });

  const personalTodos = state.personalTodos || [];
  const personalDone = personalTodos.filter((t) => t.done).length;
  const totalAllTasks = totalHomeworkTasks + personalTodos.length;
  const doneAllTasks = doneHomeworkTasks + personalDone;
  const progressPct = totalAllTasks > 0 ? Math.round((doneAllTasks / totalAllTasks) * 100) : 0;

  const nextDueItem =
    items.find((i) => !i.isComplete && i.group === 'overdue') ||
    items.find((i) => !i.isComplete && i.group === 'today') ||
    items.find((i) => !i.isComplete) ||
    null;

  return {
    items,
    byId,
    totalHomeworkTasks,
    doneHomeworkTasks,
    remainingHomeworkTasks: Math.max(0, totalHomeworkTasks - doneHomeworkTasks),
    unfinishedHomeworksCount,
    overdueHomeworksCount,
    todayHomeworksCount,
    totalAllTasks,
    doneAllTasks,
    progressPct,
    nextDueItem,
  };
}

export function getPriorityMeta(priority: HomeworkPriority): {
  label: string;
  color: string;
  softBg: string;
} {
  if (priority === 'high') {
    return { label: 'Ưu tiên cao', color: 'var(--err)', softBg: 'var(--err-soft)' };
  }
  if (priority === 'low') {
    return { label: 'Nhẹ', color: 'var(--text-muted)', softBg: 'var(--bg-subtle)' };
  }
  return { label: 'Bình thường', color: 'var(--accent-ink)', softBg: 'var(--accent-soft)' };
}
