import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Search,
  Settings,
  WifiOff,
} from 'lucide-react';
import type {
  HomeworkItem,
  HomeworkTodoState,
  StudyDeck,
} from '../types';
import {
  getPriorityMeta,
  syncHomeworkTodoSummary,
  type HomeworkComputedItem,
  type HomeworkGroupKey,
} from '../utils/homeworkFormat';
import { T3_EASE, T3_LIST_CONTAINER, T3_LIST_ITEM } from '../utils/motion';
import { sfx } from '../utils/sfx';
import { HomeworkTodoPanel } from './HomeworkTodoPanel';
import { RichText } from './RichText';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';

interface HomeworkViewProps {
  homeworks: HomeworkItem[];
  todoState: HomeworkTodoState;
  decks: StudyDeck[];
  isCloudMode: boolean;
  isOnline: boolean;
  loading: boolean;
  error: string | null;
  isAdmin: boolean;
  onOpenManageHomework: () => void;
  onToggleTask: (homeworkId: string, taskId: string) => void;
  onAddPersonalTodo: (text: string) => void;
  onTogglePersonalTodo: (id: string) => void;
  onDeletePersonalTodo: (id: string) => void;
  onClearDonePersonal: () => void;
  onOpenLinkedDeck: (deckId: string) => void;
}

type StatusFilter = 'all' | 'pending' | 'done';
type MobilePane = 'assignments' | 'todo';

const GROUP_META: Record<
  HomeworkGroupKey,
  { label: string; color: string }
> = {
  overdue: { label: 'Quá hạn', color: 'var(--err)' },
  today: { label: 'Hôm nay', color: 'var(--warn)' },
  upcoming: { label: 'Sắp tới', color: 'var(--accent-ink)' },
  done: { label: 'Đã xong', color: 'var(--ok)' },
};

const GROUP_ORDER: HomeworkGroupKey[] = ['overdue', 'today', 'upcoming', 'done'];

export function HomeworkView({
  homeworks,
  todoState,
  decks,
  isCloudMode,
  isOnline,
  loading,
  error,
  isAdmin,
  onOpenManageHomework,
  onToggleTask,
  onAddPersonalTodo,
  onTogglePersonalTodo,
  onDeletePersonalTodo,
  onClearDonePersonal,
  onOpenLinkedDeck,
}: HomeworkViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [mobilePane, setMobilePane] = useState<MobilePane>('assignments');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const highlightTimerRef = useRef<number | null>(null);

  // Refresh relative deadline labels every minute
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const summary = useMemo(
    () => syncHomeworkTodoSummary(homeworks, todoState, nowMs),
    [homeworks, todoState, nowMs]
  );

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

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return summary.items.filter((item) => {
      if (subjectFilter !== 'all' && item.homework.subject !== subjectFilter) return false;
      if (statusFilter === 'pending' && item.isComplete) return false;
      if (statusFilter === 'done' && !item.isComplete) return false;
      if (!q) return true;
      const hw = item.homework;
      return (
        hw.title.toLowerCase().includes(q) ||
        hw.subject.toLowerCase().includes(q) ||
        (hw.description || '').toLowerCase().includes(q) ||
        hw.tasks.some((t) => t.text.toLowerCase().includes(q))
      );
    });
  }, [summary.items, subjectFilter, statusFilter, searchQuery]);

  const groupedItems = useMemo(() => {
    const groups: Record<HomeworkGroupKey, HomeworkComputedItem[]> = {
      overdue: [],
      today: [],
      upcoming: [],
      done: [],
    };
    for (const item of filteredItems) {
      groups[item.group].push(item);
    }
    return groups;
  }, [filteredItems]);

  const remainingTotal = Math.max(0, summary.totalAllTasks - summary.doneAllTasks);

  function handleHighlightHomework(id: string) {
    setHighlightedId(id);
    setMobilePane('assignments');
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    window.setTimeout(() => {
      cardRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedId((curr) => (curr === id ? null : curr));
    }, 2200);
  }

  return (
    <div className="mx-auto w-full space-y-5">
      {/* Page Header */}
      <div className="surface-card flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <ClipboardList
            className="h-7 w-7 shrink-0"
            style={{ color: 'var(--accent)' }}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <h1
              className="text-[26px] font-bold leading-tight tracking-tight sm:text-[30px]"
              style={{ color: 'var(--text-primary)' }}
            >
              Bài tập về nhà
            </h1>
            <p className="mt-0.5 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {homeworks.length === 0
                ? 'Chưa có bài tập được giao'
                : [
                    `${summary.unfinishedHomeworksCount} chưa xong`,
                    summary.overdueHomeworksCount > 0 ? `${summary.overdueHomeworksCount} quá hạn` : null,
                    `${summary.doneAllTasks} / ${summary.totalAllTasks} việc`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
            </p>
          </div>
        </div>

        {(!isCloudMode || isAdmin) && (
          <button
            type="button"
            onClick={() => {
              sfx.click();
              onOpenManageHomework();
            }}
            className="btn-secondary inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Quản lý</span>
          </button>
        )}
      </div>

      {/* Offline / Firebase Config Notices */}
      {!isOnline && (
        <div
          className="flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs"
          style={{
            borderColor: 'var(--warn)',
            backgroundColor: 'var(--warn-soft)',
            color: 'var(--warn)',
          }}
        >
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>Đang ngoại tuyến. Hiển thị bản lưu gần nhất trên máy.</span>
        </div>
      )}

      {!isCloudMode && (
        <div
          className="rounded-xl border px-4 py-2.5 text-xs"
          style={{
            borderColor: 'var(--border)',
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          Chưa kết nối Firebase. Bài tập đang lưu cục bộ trên trình duyệt này.
        </div>
      )}

      {error && (
        <div
          className="rounded-xl border px-4 py-2.5 text-xs"
          style={{
            borderColor: 'var(--err)',
            backgroundColor: 'var(--err-soft)',
            color: 'var(--err)',
          }}
        >
          {error}
        </div>
      )}

      {/* Mobile Pane Switcher */}
      <div className="lg:hidden">
        <SlidingSegmentedControl<MobilePane>
          fullWidth
          value={mobilePane}
          onChange={(p) => {
            sfx.click();
            setMobilePane(p);
          }}
          options={[
            {
              value: 'assignments',
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <span>Bài tập</span>
                  <span className="text-[11.5px] font-medium tabular-nums opacity-65">
                    {summary.unfinishedHomeworksCount}
                  </span>
                </span>
              ),
            },
            {
              value: 'todo',
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <span>Todo list</span>
                  <span className="text-[11.5px] font-medium tabular-nums opacity-65">
                    {remainingTotal}
                  </span>
                </span>
              ),
            },
          ]}
        />
      </div>

      {/* Side-by-side Layout (Desktop) / Switched Panes (Mobile) */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(340px,1fr)]">
        {/* LEFT COLUMN: Assignments List */}
        <div
          className={`min-w-0 space-y-4 ${
            mobilePane === 'todo' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* Compact Search + Filter Toolbar */}
          <div className="surface-card space-y-3 p-4">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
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
                  className="input-field w-full py-1.5 pl-9 pr-3 text-sm"
                />
              </div>

              <SlidingSegmentedControl<StatusFilter>
                size="xs"
                value={statusFilter}
                onChange={(val) => {
                  sfx.click();
                  setStatusFilter(val);
                }}
                options={[
                  { value: 'all', label: 'Tất cả' },
                  { value: 'pending', label: 'Chưa xong' },
                  { value: 'done', label: 'Đã xong' },
                ]}
              />
            </div>

            {subjects.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sfx.select();
                    setSubjectFilter('all');
                  }}
                  className="cursor-pointer rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors"
                  style={{
                    borderColor: subjectFilter === 'all' ? 'var(--accent)' : 'var(--border)',
                    backgroundColor: subjectFilter === 'all' ? 'var(--accent-soft)' : 'transparent',
                    color: subjectFilter === 'all' ? 'var(--accent-ink)' : 'var(--text-secondary)',
                  }}
                >
                  Tất cả môn
                </button>
                {subjects.map((subj) => {
                  const active = subjectFilter === subj;
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => {
                        sfx.select();
                        setSubjectFilter(subj);
                      }}
                      className="cursor-pointer rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors"
                      style={{
                        borderColor: active ? 'var(--accent)' : 'var(--border)',
                        backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                        color: active ? 'var(--accent-ink)' : 'var(--text-secondary)',
                      }}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Loading Skeleton */}
          {loading && homeworks.length === 0 ? (
            <div className="surface-card flex min-h-[180px] items-center justify-center p-8 text-sm" style={{ color: 'var(--text-muted)' }}>
              Đang tải bài tập...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="surface-card p-8 text-center">
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {homeworks.length === 0 ? 'Chưa có bài tập nào' : 'Không tìm thấy bài tập phù hợp'}
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                {homeworks.length === 0
                  ? !isCloudMode || isAdmin
                    ? 'Mở Quản lý để đăng bài tập kèm deadline.'
                    : 'Bài tập mới sẽ hiển thị tại đây.'
                  : 'Thử đổi bộ lọc hoặc xóa từ khóa tìm kiếm.'}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {GROUP_ORDER.map((groupKey) => {
                const list = groupedItems[groupKey];
                if (list.length === 0) return null;
                const meta = GROUP_META[groupKey];

                return (
                  <section key={groupKey} className="space-y-2.5">
                    <div className="flex items-center justify-between px-1">
                      <h2
                        className="text-xs font-bold uppercase tracking-wide"
                        style={{ color: meta.color }}
                      >
                        {meta.label}
                      </h2>
                      <span
                        className="text-xs font-medium tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {list.length}
                      </span>
                    </div>

                    <motion.div
                      variants={T3_LIST_CONTAINER}
                      initial={false}
                      animate="show"
                      className="space-y-3"
                    >
                      {list.map((item) => {
                        const hw = item.homework;
                        const prio = getPriorityMeta(hw.priority);
                        const isHighlighted = highlightedId === hw.id;
                        const linkedTitle = hw.linkedDeckId ? deckTitleMap[hw.linkedDeckId] : null;
                        const deadlineColor = item.isComplete
                          ? 'var(--ok)'
                          : item.deadlineInfo.isOverdue
                          ? 'var(--err)'
                          : item.deadlineInfo.isToday
                          ? 'var(--warn)'
                          : 'var(--text-secondary)';

                        return (
                          <motion.article
                            key={hw.id}
                            variants={T3_LIST_ITEM}
                            ref={(el) => {
                              cardRefs.current[hw.id] = el;
                            }}
                            className="surface-card space-y-3 p-5 transition-colors"
                            style={{
                              borderColor: isHighlighted ? 'var(--accent)' : undefined,
                            }}
                          >
                            {/* Top Row: Subject, Priority, Deadline */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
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
                                {item.isComplete && (
                                  <span
                                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                                    style={{
                                      backgroundColor: 'var(--ok-soft)',
                                      color: 'var(--ok)',
                                    }}
                                  >
                                    <CheckCircle2 className="h-3 w-3" />
                                    Hoàn thành
                                  </span>
                                )}
                              </div>

                              <span
                                className="inline-flex items-center gap-1 text-xs font-medium tabular-nums"
                                style={{ color: deadlineColor }}
                              >
                                <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                                <span>{item.deadlineInfo.label}</span>
                                {!item.isComplete && item.deadlineInfo.relative && (
                                  <span className="opacity-80">· {item.deadlineInfo.relative}</span>
                                )}
                              </span>
                            </div>

                            {/* Title & Description */}
                            <div className="space-y-1">
                              <h3
                                className={`text-[15.5px] font-bold leading-snug tracking-tight ${
                                  item.isComplete ? 'line-through opacity-75' : ''
                                }`}
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {hw.title}
                              </h3>
                              {hw.description && (
                                <p
                                  className="text-sm leading-relaxed"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  <RichText text={hw.description} preserveNewlines />
                                </p>
                              )}
                            </div>

                            {/* Progress Bar for Subtasks */}
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs tabular-nums">
                                <span style={{ color: 'var(--text-muted)' }}>
                                  Tiến độ: {item.doneTasks} / {item.totalTasks} đầu việc
                                </span>
                                <span
                                  className="font-semibold"
                                  style={{ color: item.isComplete ? 'var(--ok)' : 'var(--accent-ink)' }}
                                >
                                  {item.progressPct}%
                                </span>
                              </div>
                              <div
                                className="h-1.5 w-full overflow-hidden rounded-full"
                                style={{ backgroundColor: 'var(--bg-subtle)' }}
                              >
                                <motion.div
                                  className="h-full rounded-full"
                                  initial={false}
                                  animate={{ width: `${item.progressPct}%` }}
                                  transition={{ duration: 0.3, ease: T3_EASE }}
                                  style={{
                                    backgroundColor: item.isComplete ? 'var(--ok)' : 'var(--accent)',
                                  }}
                                />
                              </div>
                            </div>

                            {/* Inline Checkable Tasks (synced identically with right Todo column) */}
                            {hw.tasks.length > 0 && (
                              <div
                                className="divide-y rounded-lg border px-3"
                                style={{
                                  borderColor: 'var(--border)',
                                  backgroundColor: 'color-mix(in srgb, var(--bg-surface) 60%, transparent)',
                                }}
                              >
                                {item.effectiveTasks.map((task) => (
                                  <label
                                    key={task.key}
                                    className="flex cursor-pointer items-start gap-2.5 py-2"
                                    style={{ borderColor: 'var(--border)' }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={task.done}
                                      onChange={() => {
                                        if (!task.done) sfx.correct(1);
                                        else sfx.click();
                                        onToggleTask(task.homeworkId, task.taskId);
                                      }}
                                      className="mt-0.5 shrink-0"
                                    />
                                    <span
                                      className={`min-w-0 flex-1 text-[13.5px] leading-snug break-words ${
                                        task.done ? 'line-through' : ''
                                      }`}
                                      style={{
                                        color: task.done ? 'var(--text-muted)' : 'var(--text-primary)',
                                      }}
                                    >
                                      {task.text}
                                    </span>
                                  </label>
                                ))}
                              </div>
                            )}

                            {/* Footer: Linked Deck & Attachments */}
                            {(linkedTitle ||
                              (hw.attachments && hw.attachments.length > 0)) && (
                              <div
                                className="flex flex-wrap items-center gap-2 border-t pt-2.5"
                                style={{ borderColor: 'var(--border)' }}
                              >
                                {linkedTitle && hw.linkedDeckId && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      sfx.click();
                                      onOpenLinkedDeck(hw.linkedDeckId!);
                                    }}
                                    className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-xs"
                                  >
                                    <BookOpen className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                                    <span className="max-w-[180px] truncate">{linkedTitle}</span>
                                  </button>
                                )}
                                {hw.attachments?.map((att, idx) => (
                                  <a
                                    key={idx}
                                    href={att.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-xs no-underline"
                                  >
                                    <span className="max-w-[160px] truncate">{att.label}</span>
                                    <ArrowUpRight className="h-3 w-3 shrink-0" />
                                  </a>
                                ))}
                              </div>
                            )}
                          </motion.article>
                        );
                      })}
                    </motion.div>
                  </section>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Synced Todo List (side-by-side on Desktop) */}
        <div
          className={`min-w-0 ${
            mobilePane === 'assignments' ? 'hidden lg:block' : 'block'
          }`}
        >
          <HomeworkTodoPanel
            summary={summary}
            personalTodos={todoState.personalTodos}
            highlightedHomeworkId={highlightedId}
            onHighlightHomework={handleHighlightHomework}
            onToggleTask={onToggleTask}
            onAddPersonalTodo={onAddPersonalTodo}
            onTogglePersonalTodo={onTogglePersonalTodo}
            onDeletePersonalTodo={onDeletePersonalTodo}
            onClearDonePersonal={onClearDonePersonal}
          />
        </div>
      </div>
    </div>
  );
}
