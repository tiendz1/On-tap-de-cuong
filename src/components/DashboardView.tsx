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

  // SVG Ring math
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - masteryPct / 100);

  const modeCards: Array<{
    tab: StudyTab;
    label: string;
    desc: string;
    stat: { done: number; good: number; total: number };
    icon: typeof CheckCircle2;
    tint: string;
    tintBg: string;
  }> = [
    {
      tab: 'mcq',
      label: 'Trắc nghiệm nhiều lựa chọn',
      desc: 'Luyện nhanh từng câu, trộn đáp án, phím tắt 1-4 và giải thích tức thì.',
      stat: mcqStat,
      icon: CheckCircle2,
      tint: 'var(--accent)',
      tintBg: 'var(--accent-soft)',
    },
    {
      tab: 'true_false',
      label: 'Trắc nghiệm Đúng / Sai',
      desc: 'Chấm điểm theo thang chuẩn 0.1 - 0.25 - 0.5 - 1.0 cho từng ý a, b, c, d.',
      stat: tfStat,
      icon: Target,
      tint: '#2563eb',
      tintBg: 'rgba(37, 99, 235, 0.11)',
    },
    {
      tab: 'short_answer',
      label: 'Trả lời ngắn',
      desc: 'Gõ kết quả số, mốc năm hoặc từ khóa với đối chiếu bỏ dấu thông minh.',
      stat: saStat,
      icon: Type,
      tint: 'var(--warm)',
      tintBg: 'var(--warm-soft)',
    },
    {
      tab: 'essay',
      label: 'Tự luận (Chấm chính xác & đủ ý)',
      desc: 'Phân tích bài viết theo từng ý chuẩn, chỉ rõ ý đạt và ý cần bổ sung.',
      stat: essayStat,
      icon: PenLine,
      tint: '#9333ea',
      tintBg: 'rgba(147, 51, 234, 0.11)',
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Compact Studio Overview Header Card */}
      <section className="surface-card animate-stagger relative overflow-hidden p-4 sm:p-7">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full opacity-45 blur-2xl"
          style={{
            background:
              'radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)',
          }}
          aria-hidden="true"
        />

        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-center md:gap-6">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-extrabold tracking-tight sm:text-[28px] sm:leading-tight">
              {deck.title}
            </h1>
            <p className="mt-1 line-clamp-2 max-w-[62ch] text-sm sm:mt-2 sm:text-base" style={{ color: 'var(--text-secondary)' }}>
              {deck.scope || deck.institution || 'Học toàn diện mọi dạng bài kiểm tra và theo dõi tiến độ từng phần.'}
            </p>

            <div className="mt-3.5 flex flex-wrap items-center gap-3 sm:mt-5">
              {canUpload ? (
                <button
                  type="button"
                  onClick={() => onNavigate('upload')}
                  className="btn-primary flex items-center gap-2 px-4 py-2 text-sm sm:px-5 sm:py-2.5"
                >
                  <FileUp className="h-4 w-4" />
                  Quản trị & Tải đề
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('library')}
                  className="btn-primary flex items-center gap-2 px-4 py-2 text-sm sm:px-5 sm:py-2.5"
                >
                  <Library className="h-4 w-4" />
                  Đổi bộ đề
                </button>
              )}

              <div className="flex items-center gap-3 text-xs tabular-nums sm:gap-4 sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                <span className="flex items-center gap-1 font-medium">
                  <Flame className="h-3.5 w-3.5 sm:h-4 sm:w-4" style={{ color: 'var(--warm)' }} />
                  {settings.streakDays} ngày
                </span>
                <span className="flex items-center gap-1 font-medium">
                  <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" style={{ color: 'var(--accent)' }} />
                  {settings.totalStudyMinutes} phút
                </span>
              </div>
            </div>
          </div>

          {/* Animated SVG Mastery Ring (compact horizontal strip on mobile, full ring on sm+) */}
          <div className="flex shrink-0 items-center justify-between gap-4 border-t pt-3.5 sm:justify-start sm:border-t-0 sm:pt-0">
            <div className="relative flex h-20 w-20 items-center justify-center sm:h-28 sm:w-28">
              <svg className="-rotate-90 h-full w-full" viewBox="0 0 112 112">
                <defs>
                  <linearGradient id="masteryRingGrad" x1="0" y1="0" x2="112" y2="112" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="var(--accent)" />
                    <stop offset="100%" stopColor="var(--accent-2)" />
                  </linearGradient>
                </defs>
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="9"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#masteryRingGrad)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="ring-progress"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
                <span className="text-lg font-extrabold sm:text-2xl" style={{ color: 'var(--accent)' }}>
                  {masteryPct}%
                </span>
                <span className="hidden text-xs font-medium sm:block" style={{ color: 'var(--text-secondary)' }}>
                  nắm vững
                </span>
              </div>
            </div>

            <div className="flex flex-1 justify-around gap-4 text-sm tabular-nums sm:flex-none sm:flex-col sm:space-y-1.5">
              <div>
                <div className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>Đã luyện</div>
                <div className="text-sm font-bold sm:text-base">
                  {attemptedIds.length} / {totalQuestions} câu
                </div>
              </div>
              <div>
                <div className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>Cần ôn lại</div>
                <button
                  type="button"
                  onClick={() => onNavigate('mistakes')}
                  className="cursor-pointer border-0 bg-transparent p-0 text-sm font-bold hover:underline sm:text-base"
                  style={{ color: progress.mistakeIds.length > 0 ? 'var(--err)' : 'var(--ok)' }}
                >
                  {progress.mistakeIds.length} câu sai
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Interactive Practice Mode Cards (compact 2x2 grid on mobile!) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold sm:text-xl">Luyện theo dạng bài</h2>
          <span className="text-xs tabular-nums sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            {totalQuestions} câu
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {modeCards.map((card, i) => {
            const Icon = card.icon;
            const pct = card.stat.total > 0 ? Math.round((card.stat.good / card.stat.total) * 100) : 0;
            const disabled = card.stat.total === 0;
            const shortTitle: Record<string, string> = {
              mcq: 'Trắc nghiệm',
              true_false: 'Đúng / Sai',
              short_answer: 'Trả lời ngắn',
              essay: 'Tự luận',
            };
            return (
              <button
                key={card.tab}
                type="button"
                onClick={() => onNavigate(card.tab)}
                className="surface-card-interactive animate-stagger flex flex-col justify-between p-3.5 text-left sm:p-5"
                style={{ animationDelay: `${60 + i * 50}ms` }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11"
                      style={{ backgroundColor: card.tintBg, color: card.tint }}
                    >
                      <Icon className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                    </div>
                    <span className="text-xs font-bold tabular-nums sm:text-sm" style={{ color: disabled ? 'var(--text-secondary)' : card.tint }}>
                      {card.stat.total} câu
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-sm font-bold sm:mt-3.5 sm:text-base">
                    <span className="sm:hidden">{shortTitle[card.tab] || card.label}</span>
                    <span className="hidden sm:inline">{card.label}</span>
                  </h3>
                  <p className="mt-1 hidden text-sm sm:block" style={{ color: 'var(--text-secondary)' }}>
                    {card.desc}
                  </p>
                </div>

                <div className="mt-3 space-y-1.5 sm:mt-4 sm:space-y-2">
                  <div className="flex items-center justify-between text-xs tabular-nums sm:text-sm">
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {pct}% ({card.stat.good}/{card.stat.total})
                    </span>
                    <span className="hidden items-center gap-1 font-semibold sm:flex" style={{ color: 'var(--accent)' }}>
                      Vào học
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <div
                      className="progress-fill h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: card.tint }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Supporting Study Tools Row */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold sm:text-xl">Công cụ hỗ trợ</h2>
        <div className="grid gap-3 md:grid-cols-3 md:gap-4">
          <button
            type="button"
            onClick={() => onNavigate('outline')}
            className="surface-card-interactive animate-stagger flex items-center gap-3.5 p-4 text-left md:flex-col md:items-start md:p-5"
            style={{ animationDelay: '220ms' }}
          >
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold sm:text-base">Đọc đề cương & Che đáp án</h3>
              <p className="mt-0.5 text-xs sm:mt-1 sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                Làm mờ đáp án để tự nhẩm lại và lưu ghi chú riêng.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('flashcards')}
            className="surface-card-interactive animate-stagger flex items-center gap-3.5 p-4 text-left md:flex-col md:items-start md:p-5"
            style={{ animationDelay: '275ms' }}
          >
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--warm-soft)', color: 'var(--warm)' }}
            >
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold sm:text-base">
                Flashcards ({dueFlashcards} thẻ đến hạn)
              </h3>
              <p className="mt-0.5 text-xs sm:mt-1 sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                Lật thẻ ghi nhớ SM-2 chống quên trước kì thi.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('exam')}
            className="surface-card-interactive animate-stagger flex items-center gap-3.5 p-4 text-left md:flex-col md:items-start md:p-5"
            style={{ animationDelay: '330ms' }}
          >
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--ok-soft)', color: 'var(--ok)' }}
            >
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold sm:text-base">Thi thử tổng hợp bấm giờ</h3>
              <p className="mt-0.5 text-xs sm:mt-1 sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                Chấm điểm tự động và lưu lịch sử tiến bộ.
              </p>
            </div>
          </button>
        </div>
      </section>

      {progress.mistakeIds.length > 0 && (
        <div
          className="animate-stagger flex flex-col items-start justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center"
          style={{ borderColor: 'var(--err)', backgroundColor: 'var(--err-soft)' }}
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--err)' }} />
            <div>
              <div className="text-base font-bold">
                Bạn còn {progress.mistakeIds.length} câu cần ôn lại trong sổ tay câu sai
              </div>
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Ôn dứt điểm các câu yếu giúp tăng điểm nhanh nhất trước giờ kiểm tra.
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
            <h2 className="text-xl font-bold">Lịch sử bài thi thử gần đây</h2>
            <span className="text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              {progress.examHistory.length} lượt thi
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}>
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
                      {rec.mcqScore.toFixed(2)} / {rec.tfScore.toFixed(2)} / {rec.saScore.toFixed(2)} /{' '}
                      {rec.essayScore.toFixed(2)}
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
