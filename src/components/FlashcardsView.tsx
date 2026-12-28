import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, RotateCw, Shuffle } from 'lucide-react';
import type { DeckProgress, FlashcardItem } from '../types';
import { T3_CARD_SPRING, T3_QUESTION_MOTION, T3_REVEAL_MOTION } from '../utils/motion';
import { sfx } from '../utils/sfx';
import { shuffleFlashcards } from '../utils/shuffle';
import { isCardDue } from '../utils/srs';
import { IconTooltipButton } from './IconTooltipButton';
import { RichText } from './RichText';
import { SlidingSegmentedControl } from './SlidingSegmentedControl';

interface FlashcardsViewProps {
  cards: FlashcardItem[];
  progress: DeckProgress;
  onRateCard: (cardId: string, quality: 1 | 3 | 4 | 5) => void;
  onAddCard: (front: string, back: string, tag?: string) => void;
}

export function FlashcardsView({
  cards,
  progress,
  onRateCard,
  onAddCard,
}: FlashcardsViewProps) {
  const [workingCards, setWorkingCards] = useState<FlashcardItem[]>(() => cards);
  const [isShuffled, setIsShuffled] = useState(false);
  const [shuffleTick, setShuffleTick] = useState(0);
  const [onlyDue, setOnlyDue] = useState(false);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newTag, setNewTag] = useState('');

  useEffect(() => {
    setWorkingCards(cards);
    setIsShuffled(false);
    setIndex(0);
    setFlipped(false);
  }, [cards]);

  function handleShuffle() {
    sfx.flip();
    setWorkingCards(shuffleFlashcards(cards));
    setIsShuffled(true);
    setShuffleTick((t) => t + 1);
    setIndex(0);
    setFlipped(false);
  }

  function handleUnshuffle() {
    sfx.click();
    setWorkingCards(cards);
    setIsShuffled(false);
    setShuffleTick((t) => t + 1);
    setIndex(0);
    setFlipped(false);
  }

  const visibleCards = useMemo(() => {
    if (!onlyDue) return workingCards;
    return workingCards.filter((c) => isCardDue(progress.srs[c.id]));
  }, [workingCards, onlyDue, progress.srs]);

  const safeIndex = Math.min(index, Math.max(0, visibleCards.length - 1));
  const currentCard = visibleCards[safeIndex];
  const dueCount = cards.filter((c) => isCardDue(progress.srs[c.id])).length;

  function handleRate(quality: 1 | 3 | 4 | 5) {
    if (!currentCard) return;
    if (quality >= 4) sfx.correct(1);
    else sfx.select();
    onRateCard(currentCard.id, quality);
    setFlipped(false);
    if (!onlyDue) {
      setIndex((i) => (i + 1) % visibleCards.length);
    } else {
      setIndex(0);
    }
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        adding
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        sfx.flip();
        setFlipped((f) => !f);
      } else if (flipped) {
        if (e.key === '1') handleRate(1);
        else if (e.key === '2') handleRate(3);
        else if (e.key === '3') handleRate(4);
        else if (e.key === '4') handleRate(5);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function handleCreateCard(e: React.FormEvent) {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    onAddCard(newFront.trim(), newBack.trim(), newTag.trim() || undefined);
    setNewFront('');
    setNewBack('');
    setNewTag('');
    setAdding(false);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b pb-4" style={{ borderColor: 'var(--border)' }}>
        <div>
          <h1 className="text-2xl font-bold">Flashcards</h1>
          <p className="mt-0.5 text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {Math.max(0, cards.length - dueCount)}/{cards.length}
            {dueCount > 0 ? ` · ${dueCount} đến hạn` : ''}
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setAdding((a) => !a)}
              className="btn-secondary flex h-[34px] shrink-0 items-center gap-1 whitespace-nowrap px-2.5 text-xs sm:gap-1.5 sm:px-3 sm:text-sm"
            >
              <Plus className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Thêm thẻ</span>
              <span className="sm:hidden">Thêm</span>
            </button>

            {cards.length > 1 && (
              <IconTooltipButton
                tooltip={isShuffled ? 'Giữ 1.5s về thứ tự gốc' : 'Trộn thẻ'}
                active={isShuffled}
                onClick={handleShuffle}
                onHold={isShuffled ? handleUnshuffle : undefined}
              >
                <Shuffle className="h-4 w-4" />
              </IconTooltipButton>
            )}
          </div>

          <div className="ml-auto shrink-0">
            <SlidingSegmentedControl
              value={onlyDue ? 'due' : 'all'}
              size="sm"
              onChange={(next) => {
                sfx.select();
                setOnlyDue(next === 'due');
                setIndex(0);
                setFlipped(false);
              }}
              options={[
                {
                  value: 'all',
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <span>Tất cả</span>
                      <span className="text-[11.5px] font-medium tabular-nums opacity-65">
                        {cards.length}
                      </span>
                    </span>
                  ),
                },
                {
                  value: 'due',
                  label: (
                    <span className="inline-flex items-center gap-1.5">
                      <span>Đến hạn</span>
                      <span className="text-[11.5px] font-medium tabular-nums opacity-65">
                        {dueCount}
                      </span>
                    </span>
                  ),
                },
              ]}
            />
          </div>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {adding && (
          <motion.form
            {...T3_REVEAL_MOTION}
            onSubmit={handleCreateCard}
            className="surface-card space-y-3 p-5"
          >
            <h2 className="text-lg font-bold">Tạo thẻ ghi nhớ mới</h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">Mặt trước (Câu hỏi / Khái niệm)</label>
                <textarea
                  rows={3}
                  value={newFront}
                  onChange={(e) => setNewFront(e.target.value)}
                  placeholder="Ví dụ: Năm thành lập Liên bang Xô viết?"
                  className="input-field w-full p-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Mặt sau (Đáp án / Ý chính)</label>
                <textarea
                  rows={3}
                  value={newBack}
                  onChange={(e) => setNewBack(e.target.value)}
                  placeholder="Ví dụ: Ngày 30/12/1922, gồm 4 nước cộng hòa đầu tiên..."
                  className="input-field w-full p-3 text-sm"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                placeholder="Chủ đề (tùy chọn, ví dụ: Bài 3)"
                className="input-field min-w-[180px] max-w-xs flex-1 px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <button type="button" onClick={() => setAdding(false)} className="btn-secondary px-3.5 py-2 text-sm">
                  Hủy
                </button>
                <button type="submit" className="btn-primary px-4 py-2 text-sm">
                  Lưu thẻ
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {visibleCards.length === 0 ? (
        <div className="surface-card p-10 text-center">
          <h2 className="text-xl font-bold">
            {onlyDue ? 'Tuyệt vời! Bạn đã hoàn thành toàn bộ thẻ đến hạn hôm nay.' : 'Chưa có thẻ ghi nhớ nào.'}
          </h2>
          {onlyDue && cards.length > 0 && (
            <button
              type="button"
              onClick={() => setOnlyDue(false)}
              className="btn-primary mt-4 px-4 py-2 text-sm"
            >
              Ôn lại toàn bộ {cards.length} thẻ
            </button>
          )}
        </div>
      ) : (
        currentCard && (
          <div className="mx-auto max-w-2xl space-y-4">
            <div className="flex items-center justify-between text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              <span>
                Thẻ {safeIndex + 1} / {visibleCards.length}
                {currentCard.tag ? ` · ${currentCard.tag}` : ''}
              </span>
              <span>
                {progress.srs[currentCard.id]
                  ? `Chu kì hiện tại: ${progress.srs[currentCard.id].interval} ngày`
                  : 'Thẻ mới'}
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${currentCard.id}-${shuffleTick}`}
                {...T3_QUESTION_MOTION}
                className="flashcard-stage cursor-pointer"
                onClick={() => {
                  sfx.flip();
                  setFlipped((f) => !f);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    sfx.flip();
                    setFlipped((f) => !f);
                  }
                }}
                aria-label="Lật thẻ ghi nhớ"
              >
                <div className={`flashcard-inner min-h-[270px] ${flipped ? 'is-flipped' : ''}`}>
                  {/* Front */}
                  <div className="flashcard-face surface-card absolute inset-0 flex flex-col justify-between p-6 sm:p-8">
                    <div className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Câu hỏi
                    </div>
                    <div className="my-auto py-4 text-center text-xl font-semibold leading-relaxed">
                      <RichText text={currentCard.front} preserveNewlines />
                    </div>
                    <div className="flex items-center justify-center gap-1.5 text-sm" style={{ color: 'var(--accent)' }}>
                      <RotateCw className="h-4 w-4" />
                      Bấm hoặc nhấn Space để lật
                    </div>
                  </div>

                  {/* Back */}
                  <div
                    className="flashcard-face flashcard-back surface-card absolute inset-0 flex flex-col justify-between p-6 sm:p-8"
                    style={{ borderColor: 'var(--accent)' }}
                  >
                    <div className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>
                      Đáp án
                    </div>
                    <div className="my-auto py-4 text-base leading-relaxed">
                      <RichText text={currentCard.back} preserveNewlines />
                    </div>
                    <div className="text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                      Chọn mức độ ghi nhớ
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            <AnimatePresence mode="wait" initial={false}>
              {flipped ? (
                <motion.div
                  key="rate-bar"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={T3_CARD_SPRING}
                  className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
                >
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleRate(1)}
                    className="rounded-lg border px-3 py-2.5 text-sm font-semibold"
                    style={{ borderColor: 'var(--err)', backgroundColor: 'var(--err-soft)', color: 'var(--err)' }}
                  >
                    1. Quên (1 ngày)
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleRate(3)}
                    className="rounded-lg border px-3 py-2.5 text-sm font-semibold"
                    style={{ borderColor: 'var(--warn)', backgroundColor: 'var(--warn-soft)', color: 'var(--warn)' }}
                  >
                    2. Khó (Nhắc sớm)
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleRate(4)}
                    className="rounded-lg border px-3 py-2.5 text-sm font-semibold"
                    style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    3. Nhớ tốt
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleRate(5)}
                    className="rounded-lg border px-3 py-2.5 text-sm font-semibold"
                    style={{ borderColor: 'var(--ok)', backgroundColor: 'var(--ok-soft)', color: 'var(--ok)' }}
                  >
                    4. Rất dễ
                  </motion.button>
                </motion.div>
              ) : (
                <motion.div
                  key="flip-btn"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14 }}
                  className="flex justify-center"
                >
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.975 }}
                    onClick={() => {
                      sfx.flip();
                      setFlipped(true);
                    }}
                    className="btn-primary px-6 py-2.5 text-sm"
                  >
                    Lật xem đáp án
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      )}
    </div>
  );
}
