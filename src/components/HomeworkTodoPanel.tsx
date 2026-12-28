import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import type { PersonalTodoItem } from '../types';
import type { HomeworkTodoSummary } from '../utils/homeworkFormat';
import { T3_EASE } from '../utils/motion';
import { sfx } from '../utils/sfx';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';

interface HomeworkTodoPanelProps {
  summary: HomeworkTodoSummary;
  personalTodos: PersonalTodoItem[];
  highlightedHomeworkId: string | null;
  onHighlightHomework: (id: string) => void;
  onToggleTask: (homeworkId: string, taskId: string) => void;
  onAddPersonalTodo: (text: string) => void;
  onTogglePersonalTodo: (id: string) => void;
  onDeletePersonalTodo: (id: string) => void;
  onClearDonePersonal: () => void;
}

type TodoFilter = 'pending' | 'all';

export function HomeworkTodoPanel({
  summary,
  personalTodos,
  highlightedHomeworkId,
  onHighlightHomework,
  onToggleTask,
  onAddPersonalTodo,
  onTogglePersonalTodo,
  onDeletePersonalTodo,
  onClearDonePersonal,
}: HomeworkTodoPanelProps) {
  const [filter, setFilter] = useState<TodoFilter>('pending');
  const [newPersonalText, setNewPersonalText] = useState('');

  const visibleHomeworkGroups = useMemo(() => {
    return summary.items
      .map((item) => {
        const tasks =
          filter === 'pending'
            ? item.effectiveTasks.filter((t) => !t.done)
            : item.effectiveTasks;
        return { item, tasks };
      })
      .filter((entry) => entry.tasks.length > 0);
  }, [summary.items, filter]);

  const visiblePersonalTodos = useMemo(() => {
    if (filter === 'pending') return personalTodos.filter((t) => !t.done);
    return personalTodos;
  }, [personalTodos, filter]);

  const hasDonePersonal = personalTodos.some((t) => t.done);
  const remainingTotal = Math.max(0, summary.totalAllTasks - summary.doneAllTasks);

  function handleSubmitPersonal(e: React.FormEvent) {
    e.preventDefault();
    const text = newPersonalText.trim();
    if (!text) return;
    sfx.correct(1);
    onAddPersonalTodo(text);
    setNewPersonalText('');
  }

  return (
    <aside
      className="surface-card flex flex-col p-5 sm:p-5 lg:sticky lg:top-8"
      aria-label="Todo list đồng bộ"
    >
      {/* Header + Live Progress */}
      <div className="space-y-3 border-b pb-3.5" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2
              className="text-[15px] font-bold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              Todo list
            </h2>
            <p
              className="mt-0.5 text-xs tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {summary.totalAllTasks === 0
                ? 'Chưa có đầu việc'
                : `${summary.doneAllTasks} / ${summary.totalAllTasks} · ${summary.progressPct}%`}
            </p>
          </div>
          {remainingTotal > 0 ? (
            <span
              className="shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-semibold tabular-nums"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-ink)',
              }}
            >
              Còn {remainingTotal}
            </span>
          ) : summary.totalAllTasks > 0 ? (
            <span
              className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold"
              style={{
                backgroundColor: 'var(--ok-soft)',
                color: 'var(--ok)',
              }}
            >
              <CheckCircle2 className="h-3 w-3" />
              Xong
            </span>
          ) : null}
        </div>

        {/* Thin Progress Bar */}
        <div
          className="h-1.5 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--bg-subtle)' }}
        >
          <motion.div
            className="h-full rounded-full"
            initial={false}
            animate={{ width: `${summary.progressPct}%` }}
            transition={{ duration: 0.32, ease: T3_EASE }}
            style={{
              backgroundColor:
                summary.progressPct === 100 && summary.totalAllTasks > 0
                  ? 'var(--ok)'
                  : 'var(--accent)',
            }}
          />
        </div>

        <SlidingSegmentedControl<TodoFilter>
          size="xs"
          fullWidth
          value={filter}
          onChange={(val) => {
            sfx.click();
            setFilter(val);
          }}
          options={[
            {
              value: 'pending',
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <span>Cần làm</span>
                  {remainingTotal > 0 && (
                    <span className="text-[11px] font-medium tabular-nums opacity-65">
                      {remainingTotal}
                    </span>
                  )}
                </span>
              ),
            },
            {
              value: 'all',
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <span>Tất cả</span>
                  <span className="text-[11px] font-medium tabular-nums opacity-65">
                    {summary.totalAllTasks}
                  </span>
                </span>
              ),
            },
          ]}
        />
      </div>

      {/* Synced Tasks List */}
      <div className="no-scrollbar mt-3.5 max-h-[56vh] space-y-4 overflow-y-auto pr-0.5 lg:max-h-[calc(100dvh-21rem)]">
        {visibleHomeworkGroups.length === 0 && visiblePersonalTodos.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
              {summary.totalAllTasks === 0
                ? 'Chưa có việc nào'
                : 'Đã hoàn thành hết việc cần làm'}
            </p>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              {summary.totalAllTasks === 0
                ? 'Bài tập Admin đăng sẽ tự thêm vào đây.'
                : 'Chuyển sang Tất cả để xem lại.'}
            </p>
          </div>
        ) : (
          <>
            {visibleHomeworkGroups.map(({ item, tasks }) => {
              const isHighlighted = highlightedHomeworkId === item.homework.id;
              const deadlineColor = item.isComplete
                ? 'var(--ok)'
                : item.deadlineInfo.isOverdue
                ? 'var(--err)'
                : item.deadlineInfo.isToday
                ? 'var(--warn)'
                : 'var(--text-muted)';

              return (
                <section key={item.homework.id} className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      sfx.select();
                      onHighlightHomework(item.homework.id);
                    }}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border-0 bg-transparent px-1 py-0.5 text-left transition-colors hover:bg-[var(--bg-subtle)]"
                    style={{
                      backgroundColor: isHighlighted ? 'var(--accent-soft)' : undefined,
                    }}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        className="shrink-0 rounded px-1.5 py-0.5 text-[10.5px] font-semibold"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {item.homework.subject}
                      </span>
                      <span
                        className="truncate text-[12.5px] font-semibold"
                        style={{
                          color: item.isComplete ? 'var(--text-muted)' : 'var(--text-primary)',
                        }}
                      >
                        {item.homework.title}
                      </span>
                    </span>
                    <span
                      className="shrink-0 text-[11px] font-medium tabular-nums"
                      style={{ color: deadlineColor }}
                    >
                      {item.deadlineInfo.isToday
                        ? item.deadlineInfo.label.replace('Hôm nay · ', '')
                        : item.deadlineInfo.label.split(' · ')[1] || item.deadlineInfo.label}
                    </span>
                  </button>

                  <div
                    className="divide-y rounded-lg border px-2.5"
                    style={{
                      borderColor: isHighlighted ? 'var(--accent)' : 'var(--border)',
                      backgroundColor: 'color-mix(in srgb, var(--bg-surface) 70%, transparent)',
                    }}
                  >
                    <AnimatePresence initial={false}>
                      {tasks.map((task) => (
                        <motion.label
                          key={task.key}
                          layout
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.16, ease: T3_EASE }}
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
                            className={`min-w-0 flex-1 text-[13px] leading-snug break-words transition-colors ${
                              task.done ? 'line-through' : ''
                            }`}
                            style={{
                              color: task.done ? 'var(--text-muted)' : 'var(--text-primary)',
                            }}
                          >
                            {task.text}
                          </span>
                        </motion.label>
                      ))}
                    </AnimatePresence>
                  </div>
                </section>
              );
            })}

            {visiblePersonalTodos.length > 0 && (
              <section className="space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wide"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Việc cá nhân
                  </span>
                  {hasDonePersonal && filter === 'all' && (
                    <button
                      type="button"
                      onClick={() => {
                        sfx.click();
                        onClearDonePersonal();
                      }}
                      className="cursor-pointer border-0 bg-transparent p-0 text-[11px] font-medium hover:underline"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Xóa mục xong
                    </button>
                  )}
                </div>

                <div
                  className="divide-y rounded-lg border px-2.5"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: 'color-mix(in srgb, var(--bg-surface) 70%, transparent)',
                  }}
                >
                  <AnimatePresence initial={false}>
                    {visiblePersonalTodos.map((todo) => (
                      <motion.div
                        key={todo.id}
                        layout
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.16, ease: T3_EASE }}
                        className="group flex items-start gap-2.5 py-2"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <input
                          type="checkbox"
                          checked={todo.done}
                          onChange={() => {
                            if (!todo.done) sfx.correct(1);
                            else sfx.click();
                            onTogglePersonalTodo(todo.id);
                          }}
                          className="mt-0.5 shrink-0"
                          aria-label={todo.text}
                        />
                        <span
                          className={`min-w-0 flex-1 text-[13px] leading-snug break-words ${
                            todo.done ? 'line-through' : ''
                          }`}
                          style={{
                            color: todo.done ? 'var(--text-muted)' : 'var(--text-primary)',
                          }}
                        >
                          {todo.text}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            sfx.click();
                            onDeletePersonalTodo(todo.id);
                          }}
                          className="shrink-0 cursor-pointer rounded border-0 bg-transparent p-0.5 opacity-60 transition-opacity hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                          style={{ color: 'var(--text-muted)' }}
                          aria-label="Xóa việc cá nhân"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {/* Add Personal Todo Input */}
      <form
        onSubmit={handleSubmitPersonal}
        className="mt-3.5 flex items-center gap-2 border-t pt-3"
        style={{ borderColor: 'var(--border)' }}
      >
        <input
          type="text"
          value={newPersonalText}
          onChange={(e) => setNewPersonalText(e.target.value)}
          placeholder="Thêm việc cá nhân..."
          maxLength={200}
          className="input-field min-w-0 flex-1 px-3 py-1.5 text-[13px]"
        />
        <button
          type="submit"
          disabled={!newPersonalText.trim()}
          className="btn-secondary flex h-[34px] w-[34px] shrink-0 items-center justify-center p-0"
          aria-label="Thêm việc cá nhân"
          title="Thêm việc cá nhân"
        >
          <Plus className="h-4 w-4" />
        </button>
      </form>
    </aside>
  );
}
