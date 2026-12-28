import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  AlignLeft,
  BookOpen,
  CalendarClock,
  Check,
  ChevronDown,
  Copy,
  Flag,
  Layers,
  Link2,
  ListTodo,
  Loader2,
  Plus,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import type {
  HomeworkItem,
  HomeworkPriority,
  StudyDeck,
} from '../types';
import {
  HOMEWORK_TEMPLATE_TEXT,
  SUBJECT_SUGGESTIONS,
  combineLocalDateTimeToIso,
  createEmptyDraft,
  createHomeworkId,
  createTaskId,
  formatHomeworkDeadline,
  getPriorityMeta,
  homeworkToDraft,
  parseHomeworkTemplate,
  type HomeworkDraft,
} from '../utils/homeworkFormat';
import { useBackdropDismiss } from '../hooks/useBackdropDismiss';
import { useSlidingIndicator } from '../hooks/useSlidingIndicator';
import { T3_CARD_SPRING, T3_EASE } from '../utils/motion';
import { sfx } from '../utils/sfx';
import { DatePickerPopover, TimePickerPopover } from './DateTimePickerPopover';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';
import { SmoothHeight } from './SmoothHeight';

interface HomeworkComposerModalProps {
  initialItem?: HomeworkItem | null;
  decks: StudyDeck[];
  existingSubjects: string[];
  onSave: (item: HomeworkItem, isUpdate: boolean) => Promise<void>;
  onClose: () => void;
}

type ComposerMode = 'form' | 'template';

function SubjectGridPicker({
  open,
  options,
  selectedValue,
  onSelect,
}: {
  open: boolean;
  options: string[];
  selectedValue: string;
  onSelect: (subject: string) => void;
}) {
  const normalizedActive = selectedValue.trim().toLowerCase();
  const activeOption = options.find((opt) => opt.toLowerCase() === normalizedActive) ?? null;
  const { containerRef, indicator } = useSlidingIndicator<HTMLDivElement>(activeOption, [
    options.length,
    open,
  ]);

  const cellClass =
    'min-w-0 truncate rounded-lg px-2 py-2 text-center text-xs font-semibold';

  return (
    <div
      className={`subject-picker-collapse ${open ? 'is-open' : ''}`}
      aria-hidden={!open}
    >
      <div className="subject-picker-collapse-inner">
        <div
          ref={containerRef}
          className="subject-picker-card relative grid grid-cols-3 gap-1 rounded-xl border p-1"
          style={{
            borderColor: 'var(--border)',
            backgroundColor: 'var(--bg-surface)',
          }}
          role="listbox"
          aria-label="Danh sách môn học"
        >
          {options.map((subj) => {
            const isActive = activeOption === subj;
            return (
              <button
                key={subj}
                type="button"
                role="option"
                tabIndex={open ? 0 : -1}
                aria-selected={isActive}
                data-slide-active={isActive ? 'true' : undefined}
                onClick={() => {
                  sfx.select();
                  onSelect(subj);
                }}
                className={`${cellClass} cursor-pointer border-0 bg-transparent active:scale-[0.97]`}
                style={{ color: 'var(--text-secondary)' }}
              >
                {subj}
              </button>
            );
          })}

          {/* Single clipped overlay: inverts background & text strictly inside the sliding active region */}
          <div
            data-slide-pill="true"
            aria-hidden="true"
            className="subject-picker-active-layer pointer-events-none absolute inset-0 grid grid-cols-3 gap-1 p-1"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-text)',
              opacity: indicator.visible ? 1 : 0,
              clipPath: indicator.visible
                ? `inset(${indicator.y}px calc(100% - ${indicator.x + indicator.width}px) calc(100% - ${indicator.y + indicator.height}px) ${indicator.x}px round 8px)`
                : 'inset(0 100% 100% 0 round 8px)',
              transition: indicator.ready
                ? 'clip-path 280ms cubic-bezier(0.22, 1.12, 0.36, 1), opacity 160ms ease-out'
                : 'none',
            }}
          >
            {options.map((subj) => (
              <span key={subj} className={cellClass}>
                {subj}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function HomeworkComposerModal({
  initialItem,
  decks,
  existingSubjects,
  onSave,
  onClose,
}: HomeworkComposerModalProps) {
  const isEditing = Boolean(initialItem);
  const [mode, setMode] = useState<ComposerMode>('form');
  const [draft, setDraft] = useState<HomeworkDraft>(() =>
    initialItem ? homeworkToDraft(initialItem) : createEmptyDraft()
  );
  const [templateText, setTemplateText] = useState(HOMEWORK_TEMPLATE_TEXT);
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [blurReady, setBlurReady] = useState(false);
  const [subjectPickerOpen, setSubjectPickerOpen] = useState(false);
  const subjectPickerRef = useRef<HTMLDivElement>(null);
  const backdropDismiss = useBackdropDismiss(onClose);
  const [maxBodyHeight, setMaxBodyHeight] = useState(() =>
    typeof window !== 'undefined' ? Math.max(300, Math.min(window.innerHeight - 190, 620)) : 560
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (subjectPickerOpen) {
          setSubjectPickerOpen(false);
          return;
        }
        onClose();
      }
    }
    function onFocusIn(e: FocusEvent) {
      if (!subjectPickerOpen || !subjectPickerRef.current) return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        !subjectPickerRef.current.contains(target) &&
        target.matches('input, textarea, select')
      ) {
        setSubjectPickerOpen(false);
      }
    }
    function onPointerDownField(e: PointerEvent) {
      if (!subjectPickerOpen || !subjectPickerRef.current) return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        !subjectPickerRef.current.contains(target) &&
        target.closest('input, textarea, select')
      ) {
        setSubjectPickerOpen(false);
      }
    }
    function onResize() {
      setMaxBodyHeight(Math.max(300, Math.min(window.innerHeight - 190, 620)));
    }
    window.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('pointerdown', onPointerDownField);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('pointerdown', onPointerDownField);
      window.removeEventListener('resize', onResize);
    };
  }, [onClose, subjectPickerOpen]);

  const subjectOptions = useMemo(() => {
    const merged: string[] = [];
    const seen = new Set<string>();
    for (const raw of [...SUBJECT_SUGGESTIONS, ...existingSubjects]) {
      const label = raw.trim();
      const key = label.toLowerCase();
      if (!label || seen.has(key)) continue;
      seen.add(key);
      merged.push(label);
    }
    return merged;
  }, [existingSubjects]);

  const parsedTemplate = useMemo(
    () => (mode === 'template' ? parseHomeworkTemplate(templateText, decks) : null),
    [mode, templateText, decks]
  );

  const previewDraft = mode === 'template' && parsedTemplate ? parsedTemplate.draft : draft;
  const previewDueIso = useMemo(
    () => combineLocalDateTimeToIso(previewDraft.dueDate, previewDraft.dueTime),
    [previewDraft.dueDate, previewDraft.dueTime]
  );
  const previewTasks = useMemo(
    () => previewDraft.tasks.filter((t) => t.text.trim().length > 0),
    [previewDraft.tasks]
  );

  function updateTaskText(id: string, text: string) {
    setDraft((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, text } : t)),
    }));
  }

  function addTaskRow() {
    setDraft((prev) => {
      if (prev.tasks.length >= 30) return prev;
      return {
        ...prev,
        tasks: [...prev.tasks, { id: createTaskId(prev.tasks.length), text: '' }],
      };
    });
  }

  function removeTaskRow(id: string) {
    setDraft((prev) => {
      const next = prev.tasks.filter((t) => t.id !== id);
      return {
        ...prev,
        tasks: next.length > 0 ? next : [{ id: createTaskId(0), text: '' }],
      };
    });
  }

  function addAttachmentRow() {
    setDraft((prev) => {
      if (prev.attachments.length >= 10) return prev;
      return {
        ...prev,
        attachments: [...prev.attachments, { label: '', url: '' }],
      };
    });
  }

  function updateAttachment(idx: number, field: 'label' | 'url', value: string) {
    setDraft((prev) => ({
      ...prev,
      attachments: prev.attachments.map((a, i) => (i === idx ? { ...a, [field]: value } : a)),
    }));
  }

  function removeAttachment(idx: number) {
    setDraft((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== idx),
    }));
  }

  async function handleCopySample() {
    try {
      await navigator.clipboard.writeText(HOMEWORK_TEMPLATE_TEXT);
      setCopiedTemplate(true);
      sfx.correct(1);
      window.setTimeout(() => setCopiedTemplate(false), 1800);
    } catch {
      sfx.wrong();
    }
  }

  function handleApplyTemplateToForm() {
    if (!parsedTemplate) return;
    setDraft({
      ...parsedTemplate.draft,
      tasks:
        parsedTemplate.draft.tasks.length > 0
          ? parsedTemplate.draft.tasks
          : [{ id: createTaskId(0), text: '' }],
    });
    setMode('form');
    sfx.click();
  }

  async function handleSubmit() {
    setSubmitError(null);
    const activeDraft = mode === 'template' && parsedTemplate ? parsedTemplate.draft : draft;

    if (mode === 'template' && parsedTemplate && parsedTemplate.errors.length > 0) {
      setSubmitError(parsedTemplate.errors[0]);
      sfx.wrong();
      return;
    }

    const title = activeDraft.title.trim();
    const subject = activeDraft.subject.trim();
    if (!subject) {
      setSubmitError('Nhập tên môn học.');
      return;
    }
    if (!title) {
      setSubmitError('Nhập tiêu đề bài tập.');
      return;
    }

    const dueAt = combineLocalDateTimeToIso(activeDraft.dueDate, activeDraft.dueTime);
    if (!dueAt) {
      setSubmitError('Chọn ngày và giờ hạn nộp hợp lệ.');
      return;
    }

    const cleanTasks = activeDraft.tasks
      .map((t, idx) => ({
        id: t.id || createTaskId(idx),
        text: t.text.trim(),
      }))
      .filter((t) => t.text.length > 0)
      .slice(0, 30);

    const cleanAttachments = activeDraft.attachments
      .map((a) => ({ label: a.label.trim() || 'Tài liệu', url: a.url.trim() }))
      .filter((a) => /^https?:\/\//i.test(a.url))
      .slice(0, 10);

    const nowIso = new Date().toISOString();
    const item: HomeworkItem = {
      id: initialItem?.id || createHomeworkId(),
      title,
      subject,
      description: activeDraft.description.trim() || undefined,
      dueAt,
      priority: activeDraft.priority,
      tasks: cleanTasks,
      attachments: cleanAttachments.length > 0 ? cleanAttachments : undefined,
      linkedDeckId: activeDraft.linkedDeckId || undefined,
      createdAt: initialItem?.createdAt || nowIso,
      updatedAt: nowIso,
      createdByUid: initialItem?.createdByUid,
    };

    setSaving(true);
    try {
      await onSave(item, isEditing);
      sfx.correct(1);
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Không thể lưu bài tập. Thử lại sau.'
      );
      sfx.wrong();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      {...backdropDismiss}
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Chỉnh sửa bài tập' : 'Giao bài tập mới'}
    >
      {/* Direct-Blur Backdrop Rule: sibling backdrop without backdrop-blur */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16, ease: T3_EASE }}
        className="pointer-events-none absolute inset-0 bg-black/35"
        aria-hidden="true"
      />

      <motion.div
        data-blur-ready={blurReady ? 'true' : 'false'}
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={T3_CARD_SPRING}
        onAnimationComplete={() => setBlurReady(true)}
        onClick={(e) => e.stopPropagation()}
        className="surface-popover relative z-10 flex w-full min-w-0 max-w-[640px] flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <div
          className="flex items-center justify-between gap-3 border-b px-5 py-3.5"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="min-w-0">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              {isEditing ? 'Sửa bài tập' : 'Giao bài tập mới'}
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              Mỗi đầu việc sẽ tự đồng bộ vào Todo list
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary flex h-8 w-8 shrink-0 items-center justify-center p-0"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="border-b px-5 py-2.5" style={{ borderColor: 'var(--border)' }}>
          <SlidingSegmentedControl<ComposerMode>
            size="sm"
            fullWidth
            value={mode}
            onChange={(next) => {
              sfx.click();
              setSubmitError(null);
              setMode(next);
            }}
            options={[
              { value: 'form', label: 'Biểu mẫu hướng dẫn' },
              { value: 'template', label: 'Dán nhanh theo mẫu' },
            ]}
          />
        </div>

        {/* Scrollable Content wrapped in SmoothHeight */}
        <SmoothHeight maxHeight={maxBodyHeight} scrollOnChangeKey={mode} className="px-5">
          <AnimatePresence mode="wait" initial={false}>
            {mode === 'form' ? (
              <motion.div
                key="composer-form"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: T3_EASE }}
                className="space-y-4 py-4"
              >
                {/* Subject Input + In-field 3xN Grid Picker */}
                <div ref={subjectPickerRef}>
                  <div className="space-y-2">
                    <label
                      className="flex items-center gap-1.5 text-sm font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <BookOpen className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                      <span>Môn học *</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={draft.subject}
                        onChange={(e) => setDraft((d) => ({ ...d, subject: e.target.value }))}
                        placeholder="Nhập hoặc bấm chọn môn học..."
                        maxLength={80}
                        className="input-field w-full py-2.5 pl-3 pr-11 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          sfx.click();
                          setSubjectPickerOpen((o) => !o);
                        }}
                        aria-label={subjectPickerOpen ? 'Đóng danh sách môn học' : 'Chọn môn học'}
                        title={subjectPickerOpen ? 'Đóng danh sách môn học' : 'Chọn môn học'}
                        aria-expanded={subjectPickerOpen}
                        className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent transition-colors hover:bg-[var(--bg-subtle)]"
                        style={{ color: subjectPickerOpen ? 'var(--accent)' : 'var(--text-muted)' }}
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ${
                            subjectPickerOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <SubjectGridPicker
                    open={subjectPickerOpen}
                    options={subjectOptions}
                    selectedValue={draft.subject}
                    onSelect={(subj) => setDraft((d) => ({ ...d, subject: subj }))}
                  />
                </div>

                {/* Title */}
                <div className="space-y-2">
                  <label
                    className="flex items-center gap-1.5 text-sm font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Type className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                    <span>Tiêu đề bài tập *</span>
                  </label>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                    placeholder="Ví dụ: Hoàn thành đề ôn tập chương 2..."
                    maxLength={160}
                    className="input-field w-full px-3 py-2.5 text-sm"
                  />
                </div>

                {/* Deadline + Priority */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label
                      className="flex items-center gap-1.5 text-sm font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <CalendarClock
                        className="h-4 w-4 shrink-0"
                        style={{ color: 'var(--accent)' }}
                      />
                      <span>Hạn nộp *</span>
                    </label>
                    <div className="flex gap-2">
                      <DatePickerPopover
                        value={draft.dueDate}
                        onChange={(dueDate) => setDraft((d) => ({ ...d, dueDate }))}
                      />
                      <TimePickerPopover
                        value={draft.dueTime}
                        onChange={(dueTime) => setDraft((d) => ({ ...d, dueTime }))}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label
                      className="flex items-center gap-1.5 text-sm font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Flag className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                      <span>Mức độ ưu tiên</span>
                    </label>
                    <SlidingSegmentedControl<HomeworkPriority>
                      size="sm"
                      fullWidth
                      value={draft.priority}
                      onChange={(p) => setDraft((d) => ({ ...d, priority: p }))}
                      options={[
                        { value: 'high', label: 'Cao' },
                        { value: 'normal', label: 'Vừa' },
                        { value: 'low', label: 'Nhẹ' },
                      ]}
                    />
                  </div>
                </div>

                {/* Subtasks Checklist */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      className="flex items-center gap-1.5 text-sm font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <ListTodo className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                      <span>Đầu việc con</span>
                    </label>
                    <button
                      type="button"
                      onClick={addTaskRow}
                      disabled={draft.tasks.length >= 30}
                      className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-xs font-semibold hover:underline"
                      style={{ color: 'var(--accent-ink)' }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Thêm dòng
                    </button>
                  </div>
                  <div className="space-y-2">
                    {draft.tasks.map((task, idx) => (
                      <div key={task.id} className="flex items-center gap-2">
                        <span
                          className="w-5 shrink-0 text-right text-xs font-medium tabular-nums"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {idx + 1}.
                        </span>
                        <input
                          type="text"
                          value={task.text}
                          onChange={(e) => updateTaskText(task.id, e.target.value)}
                          placeholder={`Đầu việc ${idx + 1}...`}
                          maxLength={240}
                          className="input-field min-w-0 flex-1 px-3 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => removeTaskRow(task.id)}
                          className="btn-secondary flex h-[38px] w-[38px] shrink-0 items-center justify-center p-0"
                          aria-label="Xóa dòng việc"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <label
                    className="flex items-center gap-1.5 text-sm font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <AlignLeft className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                    <span>Yêu cầu chi tiết (hỗ trợ LaTeX)</span>
                  </label>
                  <textarea
                    rows={3}
                    value={draft.description}
                    onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                    placeholder="Ghi rõ trang sách, hình thức nộp, lưu ý..."
                    maxLength={4000}
                    className="input-field w-full resize-y px-3 py-2.5 text-sm leading-relaxed"
                  />
                </div>

                {/* Linked Deck */}
                <div className="space-y-2">
                  <label
                    className="flex items-center gap-1.5 text-sm font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Layers className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                    <span>Liên kết bộ đề</span>
                  </label>
                  <select
                    value={draft.linkedDeckId}
                    onChange={(e) => setDraft((d) => ({ ...d, linkedDeckId: e.target.value }))}
                    className="input-field w-full px-3 py-2.5 text-sm"
                  >
                    <option value="">Không liên kết bộ đề</option>
                    {decks.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.subject} · {d.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Attachments */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      className="flex items-center gap-1.5 text-sm font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Link2 className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                      <span>Link tài liệu / nộp bài</span>
                    </label>
                    <button
                      type="button"
                      onClick={addAttachmentRow}
                      disabled={draft.attachments.length >= 10}
                      className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-xs font-semibold hover:underline"
                      style={{ color: 'var(--accent-ink)' }}
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      Thêm link
                    </button>
                  </div>
                  {draft.attachments.map((att, idx) => (
                    <div key={idx} className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={att.label}
                        onChange={(e) => updateAttachment(idx, 'label', e.target.value)}
                        placeholder="Tên link..."
                        maxLength={120}
                        className="input-field min-w-0 sm:w-40 px-3 py-1.5 text-sm"
                      />
                      <div className="flex min-w-0 flex-1 gap-2">
                        <input
                          type="url"
                          value={att.url}
                          onChange={(e) => updateAttachment(idx, 'url', e.target.value)}
                          placeholder="https://..."
                          maxLength={500}
                          className="input-field min-w-0 flex-1 px-3 py-1.5 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => removeAttachment(idx)}
                          className="btn-secondary flex h-[34px] w-[34px] shrink-0 items-center justify-center p-0"
                          aria-label="Xóa link"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="composer-template"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: T3_EASE }}
                className="space-y-3.5 py-4"
              >
                <div className="surface-subtle space-y-2 p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Format chuẩn cho Admin
                    </span>
                    <button
                      type="button"
                      onClick={handleCopySample}
                      className="btn-secondary inline-flex items-center gap-1 px-2 py-1 text-[11px]"
                    >
                      {copiedTemplate ? (
                        <>
                          <Check className="h-3 w-3" style={{ color: 'var(--ok)' }} />
                          <span>Đã chép</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Chép mẫu</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Copy mẫu được đưa, thay thế các phần trong dấu ngoặc nhọn <code className="font-mono">{'{...}'}</code> bằng nội dung thực tế. Mỗi đầu việc con cần xuống dòng riêng.
                  </p>
                </div>

                <textarea
                  rows={10}
                  value={templateText}
                  onChange={(e) => setTemplateText(e.target.value)}
                  placeholder="Dán nội dung bài tập theo mẫu..."
                  className="input-field w-full resize-y px-3 py-2.5 font-mono text-[12.5px] leading-relaxed"
                />

                {parsedTemplate && parsedTemplate.errors.length > 0 && (
                  <div
                    className="space-y-1 rounded-lg border p-3 text-xs"
                    style={{
                      borderColor: 'var(--err)',
                      backgroundColor: 'var(--err-soft)',
                      color: 'var(--err)',
                    }}
                  >
                    {parsedTemplate.errors.map((err, i) => (
                      <div key={i} className="flex items-start gap-1.5">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{err}</span>
                      </div>
                    ))}
                  </div>
                )}

                {parsedTemplate && parsedTemplate.warnings.length > 0 && (
                  <div
                    className="space-y-1 rounded-lg border p-3 text-xs"
                    style={{
                      borderColor: 'var(--warn)',
                      backgroundColor: 'var(--warn-soft)',
                      color: 'var(--warn)',
                    }}
                  >
                    {parsedTemplate.warnings.map((w, i) => (
                      <div key={i}>{w}</div>
                    ))}
                  </div>
                )}

                {parsedTemplate && parsedTemplate.errors.length === 0 && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleApplyTemplateToForm}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      Chỉnh tiếp trong Biểu mẫu
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Compact Live Preview of Resulting Card + Todo Sync */}
          <div className="pb-4">
            <div className="surface-subtle space-y-2 p-3.5">
              <div
                className="text-[11px] font-semibold uppercase tracking-wide"
                style={{ color: 'var(--text-muted)' }}
              >
                Xem trước Todo list
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className="rounded px-1.5 py-0.5 font-semibold"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {previewDraft.subject || 'Môn học'}
                </span>
                <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {previewDraft.title || 'Tiêu đề bài tập'}
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                  style={{
                    backgroundColor: getPriorityMeta(previewDraft.priority).softBg,
                    color: getPriorityMeta(previewDraft.priority).color,
                  }}
                >
                  {getPriorityMeta(previewDraft.priority).label}
                </span>
                {previewDueIso && (
                  <span className="ml-auto tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {formatHomeworkDeadline(previewDueIso).label}
                  </span>
                )}
              </div>
              <ul className="space-y-1 pl-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                {(previewTasks.length > 0
                  ? previewTasks
                  : [{ id: 'preview-main', text: previewDraft.title || 'Hoàn thành bài tập' }]
                )
                  .slice(0, 4)
                  .map((t) => (
                    <li key={t.id} className="flex items-center gap-2">
                      <span
                        className="inline-block h-3 w-3 shrink-0 rounded-[3px] border"
                        style={{ borderColor: 'var(--border-strong)' }}
                      />
                      <span className="truncate">{t.text}</span>
                    </li>
                  ))}
                {previewTasks.length > 4 && (
                  <li className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    +{previewTasks.length - 4} đầu việc nữa
                  </li>
                )}
              </ul>
            </div>
          </div>
        </SmoothHeight>

        {/* Footer Actions */}
        <div
          className="space-y-2 border-t px-5 py-3.5"
          style={{ borderColor: 'var(--border)' }}
        >
          {submitError && (
            <div
              className="rounded-lg border px-3 py-2 text-xs font-medium"
              style={{
                borderColor: 'var(--err)',
                backgroundColor: 'var(--err-soft)',
                color: 'var(--err)',
              }}
            >
              {submitError}
            </div>
          )}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="btn-secondary px-4 py-2 text-sm"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isEditing ? 'Lưu thay đổi' : 'Đăng bài'}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
