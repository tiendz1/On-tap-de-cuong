import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  CalendarClock,
  Link2,
  ListTodo,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { HomeworkItem, StudyDeck } from '../types';
import {
  formatHomeworkDeadline,
  getPriorityMeta,
} from '../utils/homeworkFormat';
import { sfx } from '../utils/sfx';
import { HomeworkComposerModal } from './HomeworkComposerModal';

interface HomeworkManageTabProps {
  homeworks: HomeworkItem[];
  decks: StudyDeck[];
  isCloudMode: boolean;
  canManage: boolean;
  onOpenAdminLogin: () => void;
  onSaveHomework: (item: HomeworkItem, isUpdate: boolean) => Promise<void>;
  onDeleteHomework: (id: string) => Promise<void>;
}

export function HomeworkManageTab({
  homeworks,
  decks,
  isCloudMode,
  canManage,
  onOpenAdminLogin,
  onSaveHomework,
  onDeleteHomework,
}: HomeworkManageTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<HomeworkItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const deckTitleMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const d of decks) map[d.id] = d.title;
    return map;
  }, [decks]);

  const subjects = useMemo(() => {
    const set = new Set<string>();
    for (const hw of homeworks) {
      if (hw.subject.trim()) set.add(hw.subject.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [homeworks]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return homeworks
      .slice()
      .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime())
      .filter((hw) => {
        if (subjectFilter !== 'ALL' && hw.subject !== subjectFilter) return false;
        if (!q) return true;
        return (
          hw.title.toLowerCase().includes(q) ||
          hw.subject.toLowerCase().includes(q) ||
          (hw.description || '').toLowerCase().includes(q) ||
          hw.tasks.some((t) => t.text.toLowerCase().includes(q))
        );
      });
  }, [homeworks, searchQuery, subjectFilter]);

  async function handleSave(item: HomeworkItem, isUpdate: boolean) {
    setErrorMsg(null);
    await onSaveHomework(item, isUpdate);
    setStatusMsg(isUpdate ? `Đã cập nhật "${item.title}".` : `Đã giao "${item.title}".`);
  }

  async function handleConfirmDelete(id: string, title: string) {
    setErrorMsg(null);
    try {
      await onDeleteHomework(id);
      setStatusMsg(`Đã xóa "${title}".`);
      sfx.click();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể xóa bài tập.');
      sfx.wrong();
    } finally {
      setDeletingId(null);
    }
  }

  if (isCloudMode && !canManage) {
    return (
      <div className="surface-card flex flex-col items-center justify-center gap-3 p-8 text-center">
        <Lock className="h-8 w-8" style={{ color: 'var(--text-muted)' }} />
        <div>
          <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            Cần quyền Admin để quản lý bài tập
          </h2>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Đăng nhập tài khoản Admin để giao, sửa hoặc xóa bài tập.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            sfx.click();
            onOpenAdminLogin();
          }}
          className="btn-primary px-4 py-2 text-sm"
        >
          Đăng nhập Admin
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {statusMsg && (
        <div
          className="rounded-xl border px-4 py-2.5 text-sm"
          style={{
            borderColor: 'var(--ok)',
            backgroundColor: 'var(--ok-soft)',
            color: 'var(--ok)',
          }}
        >
          {statusMsg}
        </div>
      )}

      {errorMsg && (
        <div
          className="rounded-xl border px-4 py-2.5 text-sm"
          style={{
            borderColor: 'var(--err)',
            backgroundColor: 'var(--err-soft)',
            color: 'var(--err)',
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Action & Filter Toolbar */}
      <div className="surface-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm bài tập, môn học..."
            className="input-field w-full py-2 pl-9 pr-3 text-sm"
          />
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => {
            sfx.select();
            setSubjectFilter(e.target.value);
          }}
          aria-label="Lọc theo môn học"
          className="input-field h-[38px] px-3 text-sm sm:w-44"
        >
          <option value="ALL">Tất cả môn</option>
          {subjects.map((sub) => (
            <option key={sub} value={sub}>
              {sub}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => {
            sfx.click();
            setEditingItem(null);
            setComposerOpen(true);
          }}
          className="btn-primary inline-flex h-[38px] shrink-0 items-center justify-center gap-1.5 px-4 text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Giao bài</span>
        </button>
      </div>

      {/* Homework List */}
      {filtered.length === 0 ? (
        <div className="surface-card p-8 text-center">
          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            {homeworks.length === 0 ? 'Chưa có bài tập nào' : 'Không tìm thấy bài tập phù hợp'}
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            {homeworks.length === 0
              ? 'Bấm Giao bài để đăng bài tập kèm deadline.'
              : 'Thử đổi bộ lọc hoặc xóa từ khóa tìm kiếm.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
            <span className="font-semibold uppercase tracking-wide">Danh sách bài tập</span>
            <span>
              {filtered.length === homeworks.length
                ? `${homeworks.length} bài tập`
                : `${filtered.length} / ${homeworks.length} bài tập`}
            </span>
          </div>
          <div className="surface-card divide-y overflow-hidden" style={{ borderColor: 'var(--border)' }}>
          {filtered.map((hw) => {
            const deadline = formatHomeworkDeadline(hw.dueAt);
            const prio = getPriorityMeta(hw.priority);
            const linkedTitle = hw.linkedDeckId ? deckTitleMap[hw.linkedDeckId] : null;
            const taskCount = hw.tasks.length > 0 ? hw.tasks.length : 1;
            const deadlineColor = deadline.isOverdue
              ? 'var(--err)'
              : deadline.isToday
              ? 'var(--warn)'
              : 'var(--text-muted)';

            return (
              <div
                key={hw.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:px-5"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="rounded-md px-2 py-0.5 text-[11.5px] font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {hw.subject}
                    </span>
                    {hw.priority !== 'normal' && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: prio.softBg,
                          color: prio.color,
                        }}
                      >
                        {prio.label}
                      </span>
                    )}
                    <span
                      className="inline-flex items-center gap-1 text-xs font-medium tabular-nums"
                      style={{ color: deadlineColor }}
                    >
                      <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                      {deadline.label}
                      {deadline.relative ? ` · ${deadline.relative}` : ''}
                    </span>
                  </div>

                  <div
                    className="truncate text-sm font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {hw.title}
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <span className="inline-flex items-center gap-1">
                      <ListTodo className="h-3.5 w-3.5" />
                      {taskCount} đầu việc
                    </span>
                    {linkedTitle && (
                      <span className="inline-flex max-w-[220px] items-center gap-1 truncate">
                        <BookOpen className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{linkedTitle}</span>
                      </span>
                    )}
                    {hw.attachments && hw.attachments.length > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Link2 className="h-3.5 w-3.5" />
                        {hw.attachments.length} link
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {deletingId === hw.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setDeletingId(null)}
                        className="btn-secondary px-2.5 py-1.5 text-xs"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(hw.id, hw.title)}
                        className="cursor-pointer rounded-lg border-0 px-2.5 py-1.5 text-xs font-semibold text-white"
                        style={{ backgroundColor: 'var(--err)' }}
                      >
                        Xác nhận xóa
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          sfx.click();
                          setEditingItem(hw);
                          setComposerOpen(true);
                        }}
                        className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Sửa</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sfx.click();
                          setDeletingId(hw.id);
                        }}
                        className="btn-secondary inline-flex items-center justify-center px-2.5 py-1.5 text-xs"
                        style={{ color: 'var(--err)' }}
                        aria-label="Xóa bài tập"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
          </div>
        </div>
      )}

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {composerOpen && (
              <HomeworkComposerModal
                initialItem={editingItem}
                decks={decks}
                existingSubjects={subjects}
                onSave={handleSave}
                onClose={() => {
                  setComposerOpen(false);
                  setEditingItem(null);
                }}
              />
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
