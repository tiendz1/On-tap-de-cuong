import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  FileUp,
  Info,
  Layers,
  Palette,
  PenLine,
  Search,
  Settings,
  Star,
  Target,
  Type,
  X,
} from 'lucide-react';
import type { DeckProgress, StudyDeck, StudyTab } from '../types';
import { sfx } from '../utils/sfx';
import { motion } from 'framer-motion';
import { APP_VERSION_LABEL } from '../version';
import { DeckProgressPie } from './DeckProgressPie';
import { SmoothHeight } from './SmoothHeight';
import { useBackdropDismiss } from '../hooks/useBackdropDismiss';
import { T3_CARD_SPRING, T3_EASE } from '../utils/motion';

interface QuickSearchModalProps {
  decks: StudyDeck[];
  activeDeckId: string;
  allProgress: Record<string, DeckProgress>;
  canUpload: boolean;
  onSelectDeck: (deckId: string, targetTab?: StudyTab) => void;
  onNavigate: (tab: StudyTab) => void;
  onOpenSettings: () => void;
  onOpenAppearance?: () => void;
  onOpenAbout?: () => void;
  onClose: () => void;
}

function deckPercent(deck: StudyDeck, progress?: DeckProgress): number {
  const total =
    deck.mcq.length +
    deck.trueFalse.length +
    deck.shortAnswer.length +
    deck.essay.length;
  if (total === 0 || !progress) return 0;
  const mastered = Object.values(progress.attempts).filter(
    (a) => a.lastScore >= 0.75
  ).length;
  return Math.round((mastered / total) * 100);
}

export function QuickSearchModal({
  decks,
  activeDeckId,
  allProgress,
  canUpload,
  onSelectDeck,
  onNavigate,
  onOpenSettings,
  onOpenAppearance,
  onOpenAbout,
  onClose,
}: QuickSearchModalProps) {
  const [query, setQuery] = useState('');
  const [maxListHeight, setMaxListHeight] = useState(() =>
    typeof window !== 'undefined' ? Math.min(Math.round(window.innerHeight * 0.56), 460) : 420
  );
  const inputRef = useRef<HTMLInputElement>(null);

  function closeCleanly() {
    inputRef.current?.blur();
    onClose();
  }
  const backdropDismiss = useBackdropDismiss(closeCleanly);

  useEffect(() => {
    // Only auto-focus on non-coarse pointers (desktop); on mobile let user tap deliberately or focus safely at >=16px
    const isTouch =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768);
    if (!isTouch) {
      inputRef.current?.focus();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        inputRef.current?.blur();
        onClose();
      }
    }
    function onResize() {
      setMaxListHeight(Math.min(Math.round(window.innerHeight * 0.56), 460));
    }
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [onClose]);

  const q = query.trim().toLowerCase();

  const matchingDecks = useMemo(() => {
    if (!q) return decks;
    return decks.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        (d.subject || '').toLowerCase().includes(q) ||
        (d.scope || '').toLowerCase().includes(q)
    );
  }, [decks, q]);

  const actions = useMemo(
    () =>
      [
        { id: 'today', label: 'Hôm nay', hint: 'Trang chính', icon: Star, run: () => onNavigate('dashboard') },
        { id: 'homework', label: 'Bài tập về nhà', hint: 'Deadline và Todo list', icon: ClipboardList, run: () => onNavigate('homework') },
        { id: 'practice_all', label: 'Làm cả đề (Tất cả dạng)', hint: 'Bộ đề đang học', icon: Target, run: () => onNavigate('practice_all') },
        { id: 'mcq', label: 'Luyện trắc nghiệm', hint: 'Bộ đề đang học', icon: Target, run: () => onNavigate('mcq') },
        { id: 'tf', label: 'Luyện Đúng / Sai', hint: 'Bộ đề đang học', icon: Target, run: () => onNavigate('true_false') },
        { id: 'sa', label: 'Luyện trả lời ngắn', hint: 'Bộ đề đang học', icon: Type, run: () => onNavigate('short_answer') },
        { id: 'essay', label: 'Luyện tự luận', hint: 'Bộ đề đang học', icon: PenLine, run: () => onNavigate('essay') },
        { id: 'flashcards', label: 'Flashcards', hint: 'Bộ đề đang học', icon: Layers, run: () => onNavigate('flashcards') },
        { id: 'outline', label: 'Đề cương', hint: 'Bộ đề đang học', icon: BookOpen, run: () => onNavigate('outline') },
        { id: 'exam', label: 'Thi thử bấm giờ', hint: 'Bộ đề đang học', icon: ClipboardCheck, run: () => onNavigate('exam') },
        { id: 'mistakes', label: 'Sổ tay câu sai', hint: 'Ôn lại điểm yếu', icon: AlertCircle, run: () => onNavigate('mistakes') },
        ...(canUpload
          ? [{ id: 'upload', label: 'Quản lý', hint: 'Đề cương và Bài tập', icon: FileUp, run: () => onNavigate('upload') }]
          : []),
        ...(onOpenAppearance
          ? [{ id: 'appearance', label: 'Giao diện & Chủ đề', hint: 'Sáng/Tối, màu, kính mờ, nền', icon: Palette, run: onOpenAppearance }]
          : []),
        { id: 'settings', label: 'Cài đặt', hint: 'Âm thanh, AI, PDF', icon: Settings, run: onOpenSettings },
        ...(onOpenAbout
          ? [{ id: 'about', label: 'Giới thiệu', hint: APP_VERSION_LABEL, icon: Info, run: onOpenAbout }]
          : []),
      ].filter(
        (a) =>
          !q ||
          a.label.toLowerCase().includes(q) ||
          a.hint.toLowerCase().includes(q)
      ),
    [q, canUpload, onNavigate, onOpenSettings, onOpenAppearance, onOpenAbout]
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-16 sm:pt-24"
      {...backdropDismiss}
      role="dialog"
      aria-modal="true"
      aria-label="Tìm nhanh đề cương và chức năng"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16, ease: T3_EASE }}
        className="pointer-events-none absolute inset-0 bg-black/35"
        aria-hidden="true"
      />
      <motion.div
        initial={{ scale: 0.965, y: -12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.975, y: -8 }}
        transition={T3_CARD_SPRING}
        className="surface-popover relative z-10 w-full max-w-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-2.5 border-b px-4 py-3"
          style={{ borderColor: 'var(--border)' }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm bộ đề, môn học hoặc chế độ ôn..."
            className="w-full border-0 bg-transparent text-base leading-normal outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
          <button
            type="button"
            onClick={closeCleanly}
            className="rounded-md p-1 hover:opacity-80"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <SmoothHeight maxHeight={maxListHeight} innerClassName="p-2">
          {matchingDecks.length > 0 && (
            <div className="mb-2">
              <div
                className="flex items-center justify-between px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide"
                style={{ color: 'var(--text-muted)' }}
              >
                <span>Kho đề cương</span>
                <span className="font-medium tabular-nums opacity-80">{matchingDecks.length}</span>
              </div>
              {matchingDecks.map((d) => {
                const isActive = d.id === activeDeckId;
                const pct = deckPercent(d, allProgress[d.id]);
                const total =
                  d.mcq.length +
                  d.trueFalse.length +
                  d.shortAnswer.length +
                  d.essay.length;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      sfx.select();
                      onSelectDeck(d.id, 'library');
                      closeCleanly();
                    }}
                    className="t3-row w-full px-2.5 py-2"
                    style={isActive ? { backgroundColor: 'var(--accent-soft)' } : undefined}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <DeckProgressPie percent={pct} size={16} />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                          {d.title}
                        </div>
                        <div className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                          {d.subject} · {total} câu
                        </div>
                      </div>
                    </div>
                    <span
                      className="shrink-0 text-xs font-medium tabular-nums"
                      style={{ color: isActive ? 'var(--accent)' : 'var(--text-muted)' }}
                    >
                      {isActive ? 'Đang chọn' : `${pct}%`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {actions.length > 0 && (
            <div>
              <div
                className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide"
                style={{ color: 'var(--text-muted)' }}
              >
                Đi tới nhanh
              </div>
              {actions.map((a) => {
                const Icon = a.icon;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      sfx.click();
                      a.run();
                      closeCleanly();
                    }}
                    className="t3-row w-full px-2.5 py-2"
                  >
                    <span className="flex items-center gap-2.5 text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      <Icon className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
                      <span>{a.label}</span>
                    </span>
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {a.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {matchingDecks.length === 0 && actions.length === 0 && (
            <div className="px-4 py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Không tìm thấy kết quả phù hợp với “{query}”.
            </div>
          )}
        </SmoothHeight>
      </motion.div>
    </div>
  );
}
