import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Cloud,
  Database,
  HardDriveDownload,
  RefreshCw,
  Search,
  Share2,
  WifiOff,
} from 'lucide-react';
import type { StudyDeck } from '../types';
import { formatOfflineSyncTime } from '../utils/offlineDeckCache';
import { sfx } from '../utils/sfx';

interface LibraryViewProps {
  decks: StudyDeck[];
  activeDeckId: string;
  isCloudMode: boolean;
  isOnline: boolean;
  offlineSyncedAt: string | null;
  cachedDeckCount: number;
  syncingOffline: boolean;
  cloudLoading: boolean;
  cloudError: string | null;
  onSyncOffline: () => void;
  onShareDeck?: (deck: StudyDeck) => void;
  onSelectDeck: (deckId: string) => void;
}

export function LibraryView({
  decks,
  activeDeckId,
  isCloudMode,
  isOnline,
  offlineSyncedAt,
  cachedDeckCount,
  syncingOffline,
  cloudLoading,
  cloudError,
  onSyncOffline,
  onShareDeck,
  onSelectDeck,
}: LibraryViewProps) {
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [copiedDeckId, setCopiedDeckId] = useState<string | null>(null);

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
        className="flex flex-col justify-between gap-2 border-b pb-4 sm:flex-row sm:items-end"
        style={{ borderColor: 'var(--border)' }}
      >
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-[28px]">
            Thư viện đề cương chung
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            {!isCloudMode
              ? 'Đang hiển thị kho đề lưu cục bộ trên trình duyệt.'
              : !isOnline
              ? cachedDeckCount > 0
                ? `Đang học ngoại tuyến (Offline) với ${cachedDeckCount} bộ đề đã lưu sẵn trên máy.`
                : 'Đang ngoại tuyến. Mở trang khi có mạng một lần để tự động lưu toàn bộ đề về máy.'
              : 'Đồng bộ từ Firebase & tự động lưu cục bộ trên máy để bạn học mượt cả khi mất mạng.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
            style={{
              borderColor: !isOnline ? 'var(--warn)' : 'var(--border)',
              backgroundColor: !isOnline ? 'var(--warn-soft)' : 'var(--bg-surface)',
              color: !isOnline ? 'var(--warn)' : 'var(--text-secondary)',
            }}
          >
            {!isCloudMode ? (
              <Database className="h-3.5 w-3.5" />
            ) : !isOnline ? (
              <WifiOff className="h-3.5 w-3.5" />
            ) : cachedDeckCount > 0 ? (
              <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--ok)' }} />
            ) : (
              <Cloud className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            )}
            <span>
              {!isCloudMode
                ? 'Lưu cục bộ'
                : !isOnline
                ? `Offline · ${cachedDeckCount > 0 ? `${cachedDeckCount} đề trên máy` : 'Đề mẫu'}`
                : cachedDeckCount > 0
                ? `Đã lưu offline (${cachedDeckCount} đề${
                    offlineSyncedAt ? ` · ${formatOfflineSyncTime(offlineSyncedAt)}` : ''
                  })`
                : 'Trực tuyến (Firestore)'}
            </span>
          </div>

          {isCloudMode && isOnline && (
            <button
              type="button"
              disabled={syncingOffline}
              onClick={() => {
                sfx.click();
                onSyncOffline();
              }}
              className="btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
              title="Tải mới và lưu toàn bộ đề về bộ nhớ máy để học offline"
            >
              {syncingOffline ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <HardDriveDownload className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              )}
              <span>{syncingOffline ? 'Đang lưu...' : 'Lưu offline'}</span>
            </button>
          )}
        </div>
      </div>

      {isCloudMode && !isOnline && cachedDeckCount === 0 && (
        <div
          className="rounded-xl border p-4 text-sm"
          style={{
            borderColor: 'var(--warn)',
            backgroundColor: 'var(--warn-soft)',
            color: 'var(--warn)',
          }}
        >
          Thiết bị đang mất mạng và chưa có bản sao thư viện đề trên máy. Hãy kết nối mạng một lần
          để ứng dụng tự động lưu toàn bộ đề vào bộ nhớ cục bộ (IndexedDB) cho những lần học offline sau.
        </div>
      )}

      {cloudError && isOnline && (
        <div
          className="rounded-xl border p-4 text-sm"
          style={{
            borderColor: 'var(--err)',
            backgroundColor: 'var(--err-soft)',
            color: 'var(--err)',
          }}
        >
          Lỗi đồng bộ thư viện: {cloudError}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--text-secondary)' }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên đề, môn học, phạm vi bài..."
            className="input-field w-full py-2.5 pl-10 pr-3 text-sm"
          />
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => {
            sfx.select();
            setSubjectFilter(e.target.value);
          }}
          aria-label="Lọc theo môn học"
          className="input-field h-10.5 px-3 text-sm font-medium sm:w-56"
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
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="surface-card h-44 animate-pulse p-5">
              <div
                className="h-5 w-2/3 rounded-md"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              />
              <div
                className="mt-3 h-4 w-full rounded-md"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              />
              <div
                className="mt-8 h-9 w-28 rounded-lg"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface-card p-10 text-center">
          <h2 className="text-lg font-bold">Không tìm thấy đề cương phù hợp</h2>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Thử đổi từ khóa tìm kiếm hoặc chọn lại "Tất cả môn học".
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((d, idx) => {
            const isActive = d.id === activeDeckId;
            return (
              <div
                key={d.id}
                onClick={() => {
                  sfx.click();
                  onSelectDeck(d.id);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    sfx.click();
                    onSelectDeck(d.id);
                  }
                }}
                className="surface-card-interactive group animate-stagger flex min-w-0 flex-col justify-between p-5 text-left"
                style={{
                  animationDelay: `${idx * 40}ms`,
                  borderColor: isActive ? 'var(--accent)' : 'var(--border)',
                  backgroundColor: isActive ? 'var(--accent-soft)' : 'var(--bg-surface)',
                }}
              >
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="min-w-0 flex-1 break-words text-lg font-bold leading-snug">{d.title}</h2>
                    <span
                      className="shrink-0 text-sm font-semibold"
                      style={{ color: 'var(--accent)' }}
                    >
                      {d.subject}
                    </span>
                  </div>
                  {d.scope && (
                    <p
                      className="mt-1.5 line-clamp-2 text-sm"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {d.scope}
                    </p>
                  )}
                </div>

                <div
                  className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3.5"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div className="text-sm tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    {d.mcq.length} TN · {d.trueFalse.length} Đ-S · {d.shortAnswer.length} TLN ·{' '}
                    {d.essay.length} Tự luận
                  </div>

                  <div className="flex items-center gap-2">
                    {onShareDeck && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onShareDeck(d);
                          setCopiedDeckId(d.id);
                          window.setTimeout(() => {
                            setCopiedDeckId((curr) => (curr === d.id ? null : curr));
                          }, 1800);
                        }}
                        className="btn-secondary flex h-9 items-center gap-1 px-2.5 text-xs font-semibold"
                        style={
                          copiedDeckId === d.id
                            ? {
                                borderColor: 'var(--ok)',
                                backgroundColor: 'var(--ok-soft)',
                                color: 'var(--ok)',
                              }
                            : undefined
                        }
                        title="Sao chép đường dẫn chia sẻ bộ đề này"
                        aria-label={`Chia sẻ đường dẫn bộ đề ${d.title}`}
                      >
                        {copiedDeckId === d.id ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Share2 className="h-3.5 w-3.5" />
                        )}
                        <span className="hidden sm:inline">
                          {copiedDeckId === d.id ? 'Đã chép' : 'Chia sẻ'}
                        </span>
                      </button>
                    )}

                    <span
                      className={
                        isActive
                          ? 'btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm'
                          : 'btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm'
                      }
                    >
                      <BookOpen className="h-4 w-4" />
                      {isActive ? 'Đang học bộ này' : 'Vào ôn tập'}
                      {!isActive && (
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                      )}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
