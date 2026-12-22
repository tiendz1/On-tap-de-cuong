import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileUp,
  Flame,
  Layers,
  Library,
  PenLine,
  Play,
  Target,
  Type,
} from 'lucide-react';
import type { AppSettings, DeckProgress, StudyDeck, StudyTab } from '../types';
import { isCardDue } from '../utils/srs';

interface DashboardViewProps {
  deck: StudyDeck;
  progress: DeckProgress;
  settings: AppSettings;
  canUpload: boolean;
  onNavigate: (tab: StudyTab) => void;
}

export function DashboardView({
  deck,
  progress,
  settings,
  canUpload,
  onNavigate,
}: DashboardViewProps) {
  const totalQuestions =
    deck.mcq.length +
    deck.trueFalse.length +
    deck.shortAnswer.length +
    deck.essay.length;

  const attemptedIds = Object.keys(progress.attempts);
  const masteredCount = Object.values(progress.attempts).filter(
    (a) => a.lastScore >= 0.75
  ).length;
  const masteryPct =
    totalQuestions > 0 ? Math.round((masteredCount / totalQuestions) * 100) : 0;

  const dueFlashcards = deck.flashcards.filter((c) => isCardDue(progress.srs[c.id])).length;

  function calcKindStats(ids: string[]) {
    const done = ids.filter((id) => Boolean(progress.attempts[id])).length;
    const good = ids.filter((id) => (progress.attempts[id]?.lastScore || 0) >= 0.75).length;
    return { done, good, total: ids.length };
  }

  const mcqStat = calcKindStats(deck.mcq.map((q) => q.id));
  const tfStat = calcKindStats(deck.trueFalse.map((q) => q.id));
  const saStat = calcKindStats(deck.shortAnswer.map((q) => q.id));
  const essayStat = calcKindStats(deck.essay.map((q) => q.id));

  const primaryStartTab: StudyTab =
    deck.mcq.length > 0
      ? 'mcq'
      : deck.trueFalse.length > 0
      ? 'true_false'
      : deck.shortAnswer.length > 0
      ? 'short_answer'
      : deck.essay.length > 0
      ? 'essay'
      : 'outline';

  // SVG Ring math
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - masteryPct / 100);

  const modeCards: Array<{
    tab: StudyTab;
    label: string;
    shortLabel: string;
    desc: string;
    stat: { done: number; good: number; total: number };
    icon: typeof CheckCircle2;
  }> = [
    {
      tab: 'mcq',
      label: 'Trắc nghiệm nhiều lựa chọn',
      shortLabel: 'Trắc nghiệm',
      desc: 'Trộn câu & đảo đáp án A/B/C/D, phím tắt 1–4 và giải thích ngay.',
      stat: mcqStat,
      icon: CheckCircle2,
    },
    {
      tab: 'true_false',
      label: 'Trắc nghiệm Đúng / Sai',
      shortLabel: 'Đúng / Sai',
      desc: 'Thang điểm chuẩn THPT (0.1 · 0.25 · 0.5 · 1.0) cho từng ý a–d.',
      stat: tfStat,
      icon: Target,
    },
    {
      tab: 'short_answer',
      label: 'Trả lời ngắn',
      shortLabel: 'Trả lời ngắn',
      desc: 'Nhập số liệu hoặc từ khóa, tự động trộn câu & ý con thông minh.',
      stat: saStat,
      icon: Type,
    },
    {
      tab: 'essay',
      label: 'Tự luận chấm ý',
      shortLabel: 'Tự luận',
      desc: 'Đối chiếu biểu điểm từng ý chính, chỉ rõ ý đạt và ý cần bổ sung.',
      stat: essayStat,
      icon: PenLine,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Tactile Study Studio Masthead — Open, Crisp, Zero Clutter */}
      <section className="surface-card animate-stagger p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center md:gap-8">
          <div className="min-w-0 flex-1">
            <h1
              className="text-2xl font-extrabold tracking-tight sm:text-[30px] sm:leading-tight"
              style={{ letterSpacing: '-0.025em' }}
            >
              {deck.title}
            </h1>
            <p
              className="mt-1.5 line-clamp-2 max-w-[62ch] text-sm sm:text-base"
              style={{ color: 'var(--text-secondary)' }}
            >
              {deck.scope ||
                deck.institution ||
                'Luyện tập đầy đủ các dạng bài kiểm tra và theo dõi tiến độ nắm vững từng phần.'}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3 sm:mt-5">
              <button
                type="button"
                onClick={() => onNavigate(primaryStartTab)}
                className="btn-primary flex items-center gap-2 px-5 py-2.5 text-sm"
              >
                <Play className="h-4 w-4 fill-current" />
                Bắt đầu luyện ngay
              </button>

              <button
                type="button"
                onClick={() => onNavigate(canUpload ? 'upload' : 'library')}
                className="btn-secondary flex items-center gap-1.5 px-4 py-2.5 text-sm"
              >
                {canUpload ? (
                  <>
                    <FileUp className="h-4 w-4" />
                    Quản trị đề
                  </>
                ) : (
                  <>
                    <Library className="h-4 w-4" />
                    Đổi bộ đề
                  </>
                )}
              </button>

              <div
                className="flex items-center gap-4 text-sm tabular-nums sm:border-l sm:pl-4"
                style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
              >
                <span className="flex items-center gap-1.5 font-semibold">
                  <Flame className="h-4 w-4" style={{ color: 'var(--warm)' }} />
                  {settings.streakDays} ngày
                </span>
                <span className="flex items-center gap-1.5 font-semibold">
                  <Clock className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                  {settings.totalStudyMinutes} phút
                </span>
              </div>
            </div>
          </div>

          {/* Crisp Mastery Ring + Stats */}
          <div
            className="flex shrink-0 items-center gap-5 border-t pt-4 md:border-l md:border-t-0 md:pl-7 md:pt-0"
            style={{ borderColor: 'var(--border)' }}
          >
            <div className="relative flex h-24 w-24 items-center justify-center">
              <svg className="-rotate-90 h-full w-full" viewBox="0 0 96 96">
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--bg-subtle)"
                  strokeWidth="8"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="ring-progress"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
                <span className="text-xl font-extrabold" style={{ color: 'var(--accent)' }}>
                  {masteryPct}%
                </span>
                <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  nắm vững
                </span>
              </div>
            </div>

            <div className="flex flex-1 justify-around gap-4 text-sm tabular-nums md:flex-none md:flex-col md:space-y-2">
              <div>
                <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Đã luyện
                </div>
                <div className="text-base font-bold">
                  {attemptedIds.length} / {totalQuestions} câu
                </div>
              </div>
              <div>
                <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Cần ôn lại
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('mistakes')}
                  className="cursor-pointer border-0 bg-transparent p-0 text-base font-bold hover:underline"
                  style={{ color: progress.mistakeIds.length > 0 ? 'var(--err)' : 'var(--ok)' }}
                >
                  {progress.mistakeIds.length} câu sai
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Tactile Study Studio Mode Tiles — Clean Outline Icons, Zero Pastel Boxes */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-bold tracking-tight">Luyện theo dạng bài</h2>
          <span className="text-sm font-medium tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            Tổng {totalQuestions} câu hỏi
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {modeCards.map((card, i) => {
            const Icon = card.icon;
            const pct =
              card.stat.total > 0 ? Math.round((card.stat.good / card.stat.total) * 100) : 0;
            const isEmpty = card.stat.total === 0;
            return (
              <button
                key={card.tab}
                type="button"
                onClick={() => onNavigate(card.tab)}
                className="surface-card-interactive group animate-stagger flex flex-col justify-between p-4 text-left sm:p-5"
                style={{
                  animationDelay: `${40 + i * 40}ms`,
                  opacity: isEmpty ? 0.72 : 1,
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Icon
                      className="h-5 w-5 shrink-0 transition-transform duration-150 group-hover:scale-110"
                      style={{ color: isEmpty ? 'var(--text-muted)' : 'var(--accent)' }}
                    />
                    <span
                      className="text-sm font-bold tabular-nums"
                      style={{ color: isEmpty ? 'var(--text-muted)' : 'var(--text-primary)' }}
                    >
                      {card.stat.total} câu
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold leading-snug">
                    <span className="sm:hidden">{card.shortLabel}</span>
                    <span className="hidden sm:inline">{card.label}</span>
                  </h3>

                  <p
                    className="mt-1 hidden text-sm leading-relaxed sm:block"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {card.desc}
                  </p>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium tabular-nums sm:text-sm">
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {pct}% ({card.stat.good}/{card.stat.total})
                    </span>
                    <span
                      className="hidden items-center gap-1 font-semibold sm:flex"
                      style={{ color: 'var(--accent)' }}
                    >
                      Vào học
                      <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" />
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <div
                      className="progress-fill h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: pct === 100 && !isEmpty ? 'var(--ok)' : 'var(--accent)',
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Connected 3-Column Study Utility Rail (One Unified Surface, Hairline Dividers) */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold tracking-tight">Công cụ ôn tập</h2>
        <div
          className="surface-card grid divide-y overflow-hidden md:grid-cols-3 md:divide-x md:divide-y-0"
          style={{ borderColor: 'var(--border)' }}
        >
          <button
            type="button"
            onClick={() => onNavigate('outline')}
            className="rail-cell group flex items-start gap-3.5 p-5 text-left"
            style={{ borderColor: 'var(--border)' }}
          >
            <BookOpen className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--accent)' }} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold">Đề cương & Che đáp án</h3>
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-1"
                  style={{ color: 'var(--text-muted)' }}
                />
              </div>
              <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                Đọc hệ thống kiến thức, làm mờ đáp án để tự nhẩm và xuất file PDF.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('flashcards')}
            className="rail-cell group flex items-start gap-3.5 p-5 text-left"
            style={{ borderColor: 'var(--border)' }}
          >
            <Layers className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--warm)' }} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold">
                  Flashcards ({dueFlashcards} đến hạn)
                </h3>
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-1"
                  style={{ color: 'var(--text-muted)' }}
                />
              </div>
              <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                Lật thẻ ghi nhớ theo thuật toán lặp lại ngắt quãng SM-2.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('exam')}
            className="rail-cell group flex items-start gap-3.5 p-5 text-left"
            style={{ borderColor: 'var(--border)' }}
          >
            <ClipboardCheck className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--ok)' }} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold">Thi thử bấm giờ</h3>
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-1"
                  style={{ color: 'var(--text-muted)' }}
                />
              </div>
              <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                Trộn toàn bộ đề thi, chấm điểm tự động và lưu lịch sử tiến bộ.
              </p>
            </div>
          </button>
        </div>
      </section>

      {progress.mistakeIds.length > 0 && (
        <div
          className="animate-stagger flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
          style={{ borderColor: 'var(--err)', backgroundColor: 'var(--err-soft)' }}
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--err)' }} />
            <div>
              <div className="text-base font-bold">
                Bạn còn {progress.mistakeIds.length} câu cần ôn lại trong sổ tay câu sai
              </div>
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Xử lý dứt điểm các câu yếu để kéo điểm nhanh nhất trước giờ kiểm tra.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('mistakes')}
            className="btn-primary shrink-0 px-4 py-2 text-sm"
          >
            Ôn ngay câu sai
          </button>
        </div>
      )}

      {progress.examHistory.length > 0 && (
        <section className="surface-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight">Lịch sử bài thi thử gần đây</h2>
            <span className="text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              {progress.examHistory.length} lượt thi
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm tabular-nums">
              <thead>
                <tr
                  className="border-b"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                >
                  <th className="py-2 pr-4 font-medium">Thời điểm</th>
                  <th className="py-2 pr-4 font-medium">Thời gian làm</th>
                  <th className="py-2 pr-4 font-medium">Điểm số</th>
                  <th className="py-2 font-medium">Chi tiết (TN / Đ-S / TLN / TL)</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {progress.examHistory.slice(0, 6).map((rec) => (
                  <tr key={rec.id} style={{ borderColor: 'var(--border)' }}>
                    <td className="py-2.5 pr-4">
                      {new Date(rec.date).toLocaleString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-2.5 pr-4">
                      {Math.floor(rec.durationSec / 60)}p {rec.durationSec % 60}s
                    </td>
                    <td className="py-2.5 pr-4 font-bold" style={{ color: 'var(--accent)' }}>
                      {rec.score.toFixed(2)} / {rec.maxScore.toFixed(2)}
                    </td>
                    <td className="py-2.5" style={{ color: 'var(--text-secondary)' }}>
                      {rec.mcqScore.toFixed(2)} / {rec.tfScore.toFixed(2)} /{' '}
                      {rec.saScore.toFixed(2)} / {rec.essayScore.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
