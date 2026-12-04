import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Heart,
  Search,
  Shuffle,
  X,
} from 'lucide-react';
import { BookItem, BookProgress } from '../types/book';
import { AchillesCoverArt } from './AchillesArtwork';

interface LibrarySearchModalProps {
  books: BookItem[];
  progressMap: Record<string, BookProgress>;
  onClose: () => void;
  onLocateOnShelf: (bookId: string) => void;
  onOpenBook: (book: BookItem, startPage?: number) => void;
  onToggleFavorite: (book: BookItem) => void;
}

type StatusFilter = 'all' | 'reading' | 'favorites' | 'finished' | 'unread';

function normalizeVi(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();
}

export const LibrarySearchModal: React.FC<LibrarySearchModalProps> = ({
  books,
  progressMap,
  onClose,
  onLocateOnShelf,
  onOpenBook,
  onToggleFavorite,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const genres = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of books) {
      const primary = b.genre.split('·')[0].trim();
      if (primary) counts.set(primary, (counts.get(primary) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name]) => name);
  }, [books]);

  const stats = useMemo(() => {
    let reading = 0;
    let favorites = 0;
    let finished = 0;
    for (const b of books) {
      const p = progressMap[b.id];
      if (p?.isFavorite) favorites++;
      if (p?.isFinished) finished++;
      else if (p && p.currentPage > 1) reading++;
    }
    return {
      all: books.length,
      reading,
      favorites,
      finished,
      unread: books.length - finished - reading,
    };
  }, [books, progressMap]);

  const filteredBooks = useMemo(() => {
    const q = normalizeVi(query.trim());
    return books.filter((b) => {
      const p = progressMap[b.id];
      if (statusFilter === 'reading' && !(p && p.currentPage > 1 && !p.isFinished)) {
        return false;
      }
      if (statusFilter === 'favorites' && !p?.isFavorite) return false;
      if (statusFilter === 'finished' && !p?.isFinished) return false;
      if (statusFilter === 'unread' && (p?.isFinished || (p && p.currentPage > 1))) {
        return false;
      }
      if (selectedGenre !== 'all') {
        const primary = b.genre.split('·')[0].trim();
        if (primary !== selectedGenre) return false;
      }
      if (!q) return true;
      const hay = normalizeVi(
        `${b.title} ${b.author} ${b.genre} ${b.series?.name || ''} ${b.year || ''}`
      );
      return hay.includes(q);
    });
  }, [books, progressMap, query, statusFilter, selectedGenre]);

  const handleRandomPick = () => {
    const pool = books.filter((b) => !progressMap[b.id]?.isFinished);
    const source = pool.length > 0 ? pool : books;
    if (source.length === 0) return;
    const picked = source[Math.floor(Math.random() * source.length)];
    onLocateOnShelf(picked.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 p-3 pt-10 sm:p-6 sm:pt-14 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[82vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-2 border-[#6B4A32] bg-[#FAF4E8] text-[#241B14] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Search Input */}
        <div className="flex items-center gap-2.5 border-b border-[#E2D4BC] bg-[#F2E8D5] px-4 py-3">
          <Search className="h-5 w-5 shrink-0 text-[#7A4B2A]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên sách, tác giả, series hoặc thể loại (vd: Backman, Trinh thám, Beartown)..."
            className="flex-1 bg-transparent text-sm text-[#241B14] placeholder:text-[#8E7A65] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded-md px-2 py-1 text-xs text-[#7A6451] hover:bg-[#E4D5BC]"
            >
              Xóa
            </button>
          )}
          <button
            type="button"
            onClick={handleRandomPick}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9AF89] bg-[#FAF4E8] px-2.5 py-1.5 text-xs font-medium text-[#5C3D28] transition hover:bg-[#EFE2CB]"
            title="Chọn ngẫu nhiên 1 cuốn chưa đọc để gợi ý hôm nay"
          >
            <Shuffle className="h-3.5 w-3.5 text-[#9E5B24]" />
            <span className="hidden sm:inline">Gợi ý ngẫu nhiên</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#6B5A4C] hover:bg-[#E5D7BF]"
            aria-label="Đóng tìm kiếm"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Status Filter & Genre Chips */}
        <div className="border-b border-[#E6DAC6] bg-[#F6EFE2] px-4 py-2.5 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', `Tất cả (${stats.all})`],
                ['reading', `Đang đọc (${stats.reading})`],
                ['favorites', `Yêu thích (${stats.favorites})`],
                ['finished', `Đã xong (${stats.finished})`],
                ['unread', `Chưa đọc (${stats.unread})`],
              ] as [StatusFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  statusFilter === key
                    ? 'bg-[#3A2317] text-[#F8E7C2] shadow-xs'
                    : 'bg-white/80 text-[#594738] hover:bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedGenre('all')}
              className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] transition ${
                selectedGenre === 'all'
                  ? 'bg-[#7A4B2A] text-white font-medium'
                  : 'border border-[#DDD0BA] bg-white/70 text-[#6B5A4C] hover:bg-white'
              }`}
            >
              Mọi thể loại
            </button>
            {genres.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setSelectedGenre((cur) => (cur === g ? 'all' : g))}
                className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] transition ${
                  selectedGenre === g
                    ? 'bg-[#7A4B2A] text-white font-medium'
                    : 'border border-[#DDD0BA] bg-white/70 text-[#6B5A4C] hover:bg-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {filteredBooks.length === 0 ? (
            <div className="py-14 text-center">
              <Search className="mx-auto h-9 w-9 text-[#B5A086]" />
              <p className="mt-3 font-display text-xl font-bold text-[#3A2B20]">
                Không tìm thấy cuốn sách nào phù hợp
              </p>
              <p className="mt-1 text-xs text-[#7A6451]">
                Thử từ khóa khác hoặc bỏ bớt bộ lọc thể loại/trạng thái.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredBooks.map((book) => {
                const prog = progressMap[book.id];
                const total = prog?.totalPages || book.totalPages || 1;
                const pct = prog?.isFinished
                  ? 100
                  : prog && prog.currentPage > 1
                    ? Math.min(99, Math.round((prog.currentPage / total) * 100))
                    : 0;

                return (
                  <div
                    key={book.id}
                    className="flex items-center gap-3 rounded-xl border border-[#E2D4BF] bg-[#FCF8F1] p-2.5 transition hover:border-[#BFA47E] hover:shadow-xs"
                  >
                    {/* Tiny cover thumb */}
                    <div
                      onClick={() => {
                        onOpenBook(
                          book,
                          prog?.bookmarkedPage || prog?.currentPage
                        );
                        onClose();
                      }}
                      className="h-16 w-11 shrink-0 cursor-pointer overflow-hidden rounded-[3px] shadow-xs"
                      style={{ backgroundColor: book.spineColor }}
                    >
                      {book.id === 'truong-ca-achilles' ? (
                        <AchillesCoverArt />
                      ) : book.coverUrl ? (
                        <img
                          src={book.coverUrl}
                          alt={book.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <div
                          className="flex h-full w-full items-center justify-center p-1 text-center font-display text-[9px] font-bold leading-tight"
                          style={{ color: book.spineTextColor }}
                        >
                          {book.title.slice(0, 12)}
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1">
                        <h3 className="truncate font-display text-base font-bold leading-tight text-[#221A14]">
                          {book.title}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(book)}
                          className={`shrink-0 rounded p-0.5 transition ${
                            prog?.isFavorite
                              ? 'text-[#C23B4E]'
                              : 'text-[#BBA890] hover:text-[#C23B4E]'
                          }`}
                          title={
                            prog?.isFavorite
                              ? 'Bỏ yêu thích'
                              : 'Thêm vào yêu thích'
                          }
                        >
                          <Heart
                            className={`h-3.5 w-3.5 ${
                              prog?.isFavorite ? 'fill-current' : ''
                            }`}
                          />
                        </button>
                      </div>
                      <p className="truncate text-[11px] text-[#6B5B4E]">
                        {book.author} · {book.year || 'PDF'}
                      </p>

                      {pct > 0 && (
                        <div className="mt-1 flex items-center gap-1.5">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E6DAC6]">
                            <div
                              className={`h-full rounded-full ${
                                prog?.isFinished
                                  ? 'bg-[#24664B]'
                                  : 'bg-[#C48B3B]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono text-[10px] text-[#7A6451]">
                            {prog?.isFinished ? (
                              <CheckCircle2 className="inline h-3 w-3 text-[#24664B]" />
                            ) : (
                              `${pct}%`
                            )}
                          </span>
                        </div>
                      )}

                      <div className="mt-1.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onOpenBook(
                              book,
                              prog?.bookmarkedPage || prog?.currentPage
                            );
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 rounded-md bg-[#3A2317] px-2 py-1 text-[10.5px] font-medium text-[#F7E8C8] transition hover:bg-[#52301E]"
                        >
                          <BookOpen className="h-3 w-3" />
                          {pct > 0 && !prog?.isFinished ? 'Đọc tiếp' : 'Đọc ngay'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onLocateOnShelf(book.id);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-[#D8C6AC] bg-white px-2 py-1 text-[10.5px] font-medium text-[#5A483A] transition hover:bg-[#F3EADD]"
                        >
                          <Compass className="h-3 w-3" />
                          Tìm trên kệ
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer tip */}
        <div className="flex items-center justify-between border-t border-[#E2D4BC] bg-[#F2E8D5] px-4 py-2 text-[11px] text-[#7A6451]">
          <span>
            Đang hiển thị <strong>{filteredBooks.length}</strong> / {books.length}{' '}
            cuốn sách
          </span>
          <span className="hidden sm:inline">
            Phím tắt: <kbd className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[10px]">Ctrl+K</kbd> mở nhanh ·{' '}
            <kbd className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd> đóng
          </span>
        </div>
      </div>
    </div>
  );
};
