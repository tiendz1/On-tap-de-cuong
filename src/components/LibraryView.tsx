import { useMemo, useState } from 'react';
import { BookOpen, Cloud, Database, Search } from 'lucide-react';
import type { StudyDeck } from '../types';

interface LibraryViewProps {
  decks: StudyDeck[];
  activeDeckId: string;
  isCloudMode: boolean;
  cloudLoading: boolean;
  cloudError: string | null;
  onSelectDeck: (deckId: string) => void;
}

export function LibraryView({
  decks,
  activeDeckId,
  isCloudMode,
  cloudLoading,
  cloudError,
  onSelectDeck,
}: LibraryViewProps) {
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');

  const subjects = useMemo(() => {
    const set = new Set<string>();
    decks.forEach((d) => {
      if (d.subject) set.add(d.subject);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [decks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return decks.filter((d) => {
      if (subjectFilter !== 'ALL' && d.subject !== subjectFilter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        (d.subject || '').toLowerCase().includes(q) ||
        (d.scope || '').toLowerCase().includes(q)
      );
    });
  }, [decks, query, subjectFilter]);

  return (
    <div className="space-y-5">
      <div
        className="flex flex-col justify-between gap-3 border-b pb-4 sm:flex-row sm:items-center"
        style={{ borderColor: 'var(--border)' }}
      >
        <div>
          <h1 className="text-2xl font-bold">Thư viện đề cương chung</h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
            {isCloudMode
              ? 'Tự động đồng bộ trực tuyến từ Firebase Database. Ai truy cập cũng có thể chọn đề và luyện tập ngay.'
              : 'Đang hiển thị kho đề mẫu tích hợp sẵn (chưa kết nối Firebase Cloud).'}
          </p>
        </div>

        <div className="flex items-center gap-2 text-sm font-medium" style={{ color: 'var(--accent)' }}>
          {isCloudMode ? <Cloud className="h-4 w-4" /> : <Database className="h-4 w-4" />}
          <span>{isCloudMode ? 'Trực tuyến (Firestore)' : 'Chế độ ngoại tuyến'}</span>
        </div>
      </div>

      {cloudError && (
        <div
          className="rounded-xl border p-4 text-sm"
          style={{ borderColor: 'var(--err)', backgroundColor: 'var(--err-soft)', color: 'var(--err)' }}
        >
          Lỗi đồng bộ thư viện: {cloudError}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--text-secondary)' }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên đề, môn học, phạm vi bài..."
            className="input-field w-full py-2 pl-9 pr-3 text-sm"
          />
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          aria-label="Lọc theo môn học"
          className="input-field h-10 px-3 text-sm sm:w-52"
        >
          <option value="ALL">Tất cả môn học ({decks.length})</option>
          {subjects.map((sub) => (
            <option key={sub} value={sub}>
              {sub}
            </option>
          ))}
        </select>
      </div>

      {cloudLoading ? (
        <div className="surface-card p-8 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
          Đang tải danh sách đề cương từ cơ sở dữ liệu...
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface-card p-8 text-center">
          <h2 className="text-lg font-bold">Không tìm thấy đề cương phù hợp</h2>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Thử đổi từ khóa tìm kiếm hoặc chọn lại "Tất cả môn học".
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((d) => {
            const isActive = d.id === activeDeckId;
            return (
              <div
                key={d.id}
                className="surface-card flex flex-col justify-between p-5"
                style={{
                  borderColor: isActive ? 'var(--accent)' : 'var(--border)',
                  backgroundColor: isActive ? 'var(--accent-soft)' : 'var(--bg-surface)',
                }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-bold leading-snug">{d.title}</h2>
                    <span className="shrink-0 text-sm font-semibold" style={{ color: 'var(--accent)' }}>
                      {d.subject}
                    </span>
                  </div>
                  {d.scope && (
                    <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                      {d.scope}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3.5" style={{ borderColor: 'var(--border)' }}>
                  <div className="text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    {d.mcq.length} TN · {d.trueFalse.length} Đ-S · {d.shortAnswer.length} TLN ·{' '}
                    {d.essay.length} Tự luận
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectDeck(d.id)}
                    className={isActive ? 'btn-secondary flex items-center gap-1.5 px-3.5 py-1.5 text-sm' : 'btn-primary flex items-center gap-1.5 px-3.5 py-1.5 text-sm'}
                  >
                    <BookOpen className="h-4 w-4" />
                    {isActive ? 'Đang học bộ này' : 'Vào ôn tập'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
