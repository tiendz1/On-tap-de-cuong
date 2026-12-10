import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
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

  const modeRows: Array<{
    tab: StudyTab;
    label: string;
    desc: string;
    stat: { done: number; good: number; total: number };
    icon: typeof CheckCircle2;
  }> = [
    {
      tab: 'mcq',
      label: 'Trắc nghiệm nhiều lựa chọn',
      desc: 'Luyện nhanh theo từng câu, đảo đáp án và xem giải thích tức thì.',
      stat: mcqStat,
      icon: CheckCircle2,
    },
    {
      tab: 'true_false',
      label: 'Trắc nghiệm Đúng / Sai',
      desc: 'Đọc đoạn tư liệu, chấm điểm theo thang chuẩn 0.1 - 0.25 - 0.5 - 1.0.',
      stat: tfStat,
      icon: Target,
    },
    {
      tab: 'short_answer',
      label: 'Trả lời ngắn',
      desc: 'Gõ mốc thời gian, khái niệm ngắn gọn với đối chiếu bỏ dấu thông minh.',
      stat: saStat,
      icon: Type,
    },
    {
      tab: 'essay',
      label: 'Tự luận (Chấm độ chính xác & đủ ý)',
      desc: 'Tự động tách từng ý chính trong đáp án chuẩn để chỉ rõ ý đạt và ý thiếu.',
      stat: essayStat,
      icon: PenLine,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-end" style={{ borderColor: 'var(--border)' }}>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">
            {deck.title}
          </h1>
          <p className="mt-1 text-base" style={{ color: 'var(--text-secondary)' }}>
            {deck.scope || deck.institution || 'Học toàn diện mọi dạng bài từ file đề cương tải lên.'}
          </p>
        </div>

        {canUpload ? (
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="btn-primary flex shrink-0 items-center justify-center gap-2 px-4 py-2.5 text-sm"
          >
            <FileUp className="h-4 w-4" />
            Quản trị & Tải đề mới
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="btn-primary flex shrink-0 items-center justify-center gap-2 px-4 py-2.5 text-sm"
          >
            <Library className="h-4 w-4" />
            Chọn đề từ Thư viện
          </button>
        )}
      </div>

      {/* Compact single-row workspace metrics without decorative badges */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="surface-card p-4">
          <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Mức độ nắm vững
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
            {masteryPct}%
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-subtle)' }}>
            <div
              className="h-full rounded-full"
              style={{ width: `${masteryPct}%`, backgroundColor: 'var(--accent)' }}
            />
          </div>
        </div>

        <div className="surface-card p-4">
          <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Câu hỏi đã luyện
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums">
            {attemptedIds.length} / {totalQuestions}
          </div>
          <div className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Đạt chuẩn: {masteredCount} câu
          </div>
        </div>

        <div className="surface-card p-4">
          <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Câu sai cần ôn lại
          </div>
          <div
            className="mt-1 text-2xl font-bold tabular-nums"
            style={{ color: progress.mistakeIds.length > 0 ? 'var(--err)' : 'var(--ok)' }}
          >
            {progress.mistakeIds.length}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('mistakes')}
            className="mt-1 text-sm font-medium underline-offset-2 hover:underline"
            style={{ color: 'var(--accent)' }}
          >
            Mở sổ tay câu sai
          </button>
        </div>

        <div className="surface-card p-4">
          <div className="flex items-center justify-between text-sm" style={{ color: 'var(--text-secondary)' }}>
            <span>Chuỗi ngày học</span>
            <Flame className="h-4 w-4" style={{ color: 'var(--warn)' }} />
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums">
            {settings.streakDays} ngày
          </div>
          <div className="mt-1 text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            Tích lũy: {settings.totalStudyMinutes} phút
          </div>
        </div>
      </div>

      {/* Main 4 question modes table-like list */}
      <section className="surface-card overflow-hidden">
        <div className="border-b px-5 py-4" style={{ borderColor: 'var(--border)' }}>
          <h2 className="text-xl font-bold">Luyện tập theo 4 dạng câu hỏi</h2>
        </div>
        <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
          {modeRows.map((row) => {
            const Icon = row.icon;
            const pct = row.stat.total > 0 ? Math.round((row.stat.good / row.stat.total) * 100) : 0;
            return (
              <div
                key={row.tab}
                className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                style={{ borderColor: 'var(--border)' }}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold">{row.label}</h3>
                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                      {row.desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-left text-sm tabular-nums sm:text-right">
                    <div className="font-semibold">
                      {row.stat.total} câu
                    </div>
                    <div style={{ color: 'var(--text-secondary)' }}>
                      Đạt {pct}% ({row.stat.good}/{row.stat.total})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(row.tab)}
                    className="btn-secondary shrink-0 px-3.5 py-2 text-sm"
                  >
                    Luyện ngay
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Supporting study tools row */}
      <div className="grid gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('outline')}
          className="surface-card flex flex-col items-start p-5 text-left transition-colors hover:border-[var(--accent)]"
        >
          <BookOpen className="mb-3 h-5 w-5" style={{ color: 'var(--accent)' }} />
          <h3 className="text-base font-semibold">Đọc đề cương & Che đáp án</h3>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Xem toàn bộ tóm tắt kiến thức, bật chế độ làm mờ đáp án để tự nhẩm và lưu ghi chú cá nhân.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('flashcards')}
          className="surface-card flex flex-col items-start p-5 text-left transition-colors hover:border-[var(--accent)]"
        >
          <Layers className="mb-3 h-5 w-5" style={{ color: 'var(--accent)' }} />
          <h3 className="text-base font-semibold">
            Flashcards lặp lại ngắt quãng ({dueFlashcards} thẻ đến hạn)
          </h3>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Ôn mốc thời gian, khái niệm và dàn ý tự luận theo thuật toán SM-2 chống quên.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('exam')}
          className="surface-card flex flex-col items-start p-5 text-left transition-colors hover:border-[var(--accent)]"
        >
          <ClipboardCheck className="mb-3 h-5 w-5" style={{ color: 'var(--accent)' }} />
          <h3 className="text-base font-semibold">Thi thử tổng hợp có bấm giờ</h3>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Ghép đủ các phần thi, tự chấm điểm theo thang chuẩn và lưu lịch sử tiến bộ.
          </p>
        </button>
      </div>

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
                    <td className="py-2.5 pr-4 font-semibold" style={{ color: 'var(--accent)' }}>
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

      {progress.mistakeIds.length > 0 && (
        <div
          className="flex flex-col items-start justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
          style={{ borderColor: 'var(--err)', backgroundColor: 'var(--err-soft)' }}
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--err)' }} />
            <div>
              <div className="text-base font-semibold">
                Bạn còn {progress.mistakeIds.length} câu làm sai hoặc tự luận dưới 70%
              </div>
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Ôn dứt điểm các câu yếu sẽ giúp tăng điểm nhanh nhất trước giờ kiểm tra.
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
    </div>
  );
}
