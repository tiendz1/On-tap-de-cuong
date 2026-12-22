import { useEffect, useMemo, useState } from 'react';
import { Plus, RotateCw, Shuffle } from 'lucide-react';
import type { DeckProgress, FlashcardItem } from '../types';
import { sfx } from '../utils/sfx';
import { shuffleFlashcards } from '../utils/shuffle';
import { isCardDue } from '../utils/srs';
import { RichText } from './RichText';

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
      <div className="flex flex-col justify-between gap-3 border-b pb-4 sm:flex-row sm:items-center" style={{ borderColor: 'var(--border)' }}>
        <div>
          <h1 className="text-2xl font-bold">Flashcards lặp lại ngắt quãng (SM-2)</h1>
          <p className="mt-0.5 text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            Tổng {cards.length} thẻ · {dueCount} thẻ đến hạn ôn hôm nay · Phím tắt: Space để lật, 1-4 để đánh giá
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border p-0.5 text-sm" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)' }}>
            <button
              type="button"
              onClick={() => {
                setOnlyDue(false);
                setIndex(0);
                setFlipped(false);
              }}
              className="rounded-md px-3 py-1.5 font-medium"
              style={{
                backgroundColor: !onlyDue ? 'var(--accent-soft)' : 'transparent',
                color: !onlyDue ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              Tất cả ({cards.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setOnlyDue(true);
                setIndex(0);
                setFlipped(false);
              }}
              className="rounded-md px-3 py-1.5 font-medium"
              style={{
                backgroundColor: onlyDue ? 'var(--accent-soft)' : 'transparent',
                color: onlyDue ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              Đến hạn ({dueCount})
            </button>
          </div>

          {cards.length > 1 && (
            <button
              type="button"
              onClick={handleShuffle}
              className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-sm"
              style={
                isShuffled
                  ? { borderColor: 'var(--accent)', color: 'var(--accent)', backgroundColor: 'var(--accent-soft)' }
                  : undefined
              }
            >
              <Shuffle key={shuffleTick} className={`h-4 w-4 ${shuffleTick > 0 ? 'animate-shuffle-spin' : ''}`} />
              Trộn thẻ
            </button>
          )}

          <button
            type="button"
            onClick={() => setAdding((a) => !a)}
            className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-sm"
          >
            <Plus className="h-4 w-4" />
            Thêm thẻ
          </button>
        </div>
      </div>

      {adding && (
        <form onSubmit={handleCreateCard} className="surface-card space-y-3 p-5">
          <h2 className="text-lg font-bold">Tạo thẻ ghi nhớ mới</h2>
          <div className="grid gap-3 md:grid-cols-2">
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
          <div className="flex items-center justify-between gap-3">
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="Chủ đề (tùy chọn, ví dụ: Bài 3)"
              className="input-field max-w-xs flex-1 px-3 py-2 text-sm"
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
        </form>
      )}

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

            <div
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
                    Bấm vào thẻ hoặc nhấn Space để xem đáp án
                  </div>
                </div>

                {/* Back */}
                <div
                  className="flashcard-face flashcard-back surface-card absolute inset-0 flex flex-col justify-between p-6 sm:p-8"
                  style={{ borderColor: 'var(--accent)' }}
                >
                  <div className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>
                    Đáp án & Kiến thức trọng tâm
                  </div>
                  <div className="my-auto py-4 text-base leading-relaxed">
                    <RichText text={currentCard.back} preserveNewlines />
                  </div>
                  <div className="text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Chọn mức độ ghi nhớ của bạn bên dưới để hẹn lịch ôn tiếp
                  </div>
                </div>
              </div>
            </div>

            {flipped ? (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => handleRate(1)}
                  className="rounded-lg border px-3 py-2.5 text-sm font-semibold"
                  style={{ borderColor: 'var(--err)', backgroundColor: 'var(--err-soft)', color: 'var(--err)' }}
                >
                  1. Quên (1 ngày)
                </button>
                <button
                  type="button"
                  onClick={() => handleRate(3)}
                  className="rounded-lg border px-3 py-2.5 text-sm font-semibold"
                  style={{ borderColor: 'var(--warn)', backgroundColor: 'var(--warn-soft)', color: 'var(--warn)' }}
                >
                  2. Khó (Nhắc sớm)
                </button>
                <button
                  type="button"
                  onClick={() => handleRate(4)}
                  className="rounded-lg border px-3 py-2.5 text-sm font-semibold"
                  style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  3. Nhớ tốt
                </button>
                <button
                  type="button"
                  onClick={() => handleRate(5)}
                  className="rounded-lg border px-3 py-2.5 text-sm font-semibold"
                  style={{ borderColor: 'var(--ok)', backgroundColor: 'var(--ok-soft)', color: 'var(--ok)' }}
                >
                  4. Rất dễ
                </button>
              </div>
            ) : (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    sfx.flip();
                    setFlipped(true);
                  }}
                  className="btn-primary px-6 py-2.5 text-sm"
                >
                  Lật xem đáp án
                </button>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
