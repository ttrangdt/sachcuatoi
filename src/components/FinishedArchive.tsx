import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Download,
  Flame,
  History,
  Layers,
  Quote,
  RotateCcw,
  Star,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import { BookItem, BookProgress } from '../types/book';
import {
  formatReadingDuration,
  formatShortDate,
  formatTimeSinceLastRead,
} from '../utils/timeFormat';
import { AchillesCoverArt } from './AchillesArtwork';

interface FinishedArchiveProps {
  allBooks: BookItem[];
  finishedBooks: BookItem[];
  progressMap: Record<string, BookProgress>;
  yearlyGoal: number;
  onChangeYearlyGoal: (goal: number) => void;
  onOpenBook: (book: BookItem, startPage?: number) => void;
  onReadAgain: (book: BookItem) => void;
  onUnmarkFinished: (bookId: string) => void;
  onUpdateBookMeta: (
    book: BookItem,
    patch: { rating?: number; review?: string }
  ) => void;
  onDeleteQuote: (book: BookItem, quoteId: string) => void;
  onToggleFlashcardMastered: (
    book: BookItem,
    cardId: string,
    mastered: boolean
  ) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => boolean;
}

type JournalTab = 'overview' | 'finished' | 'flashcards' | 'quotes';

function computeReadingStreak(progressMap: Record<string, BookProgress>): number {
  const dateSet = new Set<string>();
  for (const p of Object.values(progressMap)) {
    for (const d of p.readDates || []) {
      dateSet.add(d);
    }
  }
  if (dateSet.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  const todayStr = cursor.toISOString().slice(0, 10);
  if (!dateSet.has(todayStr)) {
    // Allow streak to continue if user read yesterday
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dateSet.has(cursor.toISOString().slice(0, 10))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function formatAccumulatedTime(seconds: number): string {
  if (!seconds || seconds < 60) return '< 1 phút';
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins} phút`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs} giờ ${remMins} phút` : `${hrs} giờ`;
}

const FinishedBookCard: React.FC<{
  book: BookItem;
  progress: BookProgress;
  now: number;
  onReadAgain: () => void;
  onUnmark: () => void;
  onUpdateMeta: (patch: { rating?: number; review?: string }) => void;
}> = ({ book, progress, now, onReadAgain, onUnmark, onUpdateMeta }) => {
  const [reviewDraft, setReviewDraft] = useState(progress.review || '');
  const [savedNotice, setSavedNotice] = useState(false);

  const durationText = formatReadingDuration(
    progress.firstOpenedAt,
    progress.finishedAt
  );
  const lastReadText = formatTimeSinceLastRead(progress.lastReadAt, now);

  const handleSaveReview = () => {
    onUpdateMeta({ review: reviewDraft.trim() });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1600);
  };

  return (
    <article className="flex flex-col sm:flex-row gap-5 rounded-2xl border border-[#DFD2BE] bg-[#FCF8F1] p-4 sm:p-5 shadow-sm transition hover:shadow-md">
      {/* Book miniature cover */}
      <div
        onClick={onReadAgain}
        className="relative h-40 w-28 shrink-0 cursor-pointer overflow-hidden rounded-r-lg rounded-l-[3px] shadow-md self-center sm:self-start"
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
            className="flex h-full flex-col justify-between p-3"
            style={{ color: book.spineTextColor }}
          >
            <span className="font-display text-base font-bold leading-snug">
              {book.title}
            </span>
            <span className="text-[10px] opacity-80">{book.author}</span>
          </div>
        )}
        <div className="absolute top-2 right-2 rounded-full bg-[#1F4E3D] p-1 text-[#E7F8EE] shadow">
          <Award className="h-3.5 w-3.5" />
        </div>
      </div>

      {/* Reading completion details */}
      <div className="flex flex-1 flex-col justify-between min-w-0">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#1F4E3D]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1F4E3D]">
                Đã đọc xong
              </span>
              <span className="text-xs text-[#8A755F]">{book.genre}</span>
            </div>

            {/* 1-5 Star Rating */}
            <div className="flex items-center gap-0.5" title="Đánh giá cuốn sách">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = (progress.rating || 0) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => onUpdateMeta({ rating: star })}
                    className={`p-0.5 transition hover:scale-110 ${
                      active ? 'text-[#D4932A]' : 'text-[#D7C9B5] hover:text-[#D4932A]'
                    }`}
                    aria-label={`Đánh giá ${star} sao`}
                  >
                    <Star className={`h-4 w-4 ${active ? 'fill-current' : ''}`} />
                  </button>
                );
              })}
            </div>
          </div>

          <h3 className="mt-1.5 font-display text-2xl font-bold text-[#221A14]">
            {book.title}
          </h3>
          <p className="font-serif text-sm italic text-[#6B5B4E]">
            {book.author}
          </p>

          {/* Metrics Grid */}
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="rounded-xl border border-[#E7DAC6] bg-[#F6EFE2] px-3 py-2">
              <div className="flex items-center gap-1.5 text-[11px] text-[#7A6451]">
                <Clock className="h-3.5 w-3.5 text-[#9E5B24]" />
                <span>Thời gian đọc xong</span>
              </div>
              <p className="mt-0.5 font-display text-lg font-bold text-[#221A14]">
                {durationText}
              </p>
            </div>

            <div className="rounded-xl border border-[#E7DAC6] bg-[#F6EFE2] px-3 py-2">
              <div className="flex items-center gap-1.5 text-[11px] text-[#7A6451]">
                <History className="h-3.5 w-3.5 text-[#8E2C2C]" />
                <span>Lần cuối đọc</span>
              </div>
              <p className="mt-0.5 font-display text-lg font-bold text-[#221A14]">
                {lastReadText}
              </p>
            </div>

            <div className="rounded-xl border border-[#E7DAC6] bg-[#F6EFE2] px-3 py-2">
              <div className="flex items-center gap-1.5 text-[11px] text-[#7A6451]">
                <Calendar className="h-3.5 w-3.5 text-[#2B5B4A]" />
                <span>Ngày hoàn thành</span>
              </div>
              <p className="mt-0.5 font-display text-lg font-bold text-[#221A14]">
                {formatShortDate(progress.finishedAt)}
              </p>
            </div>
          </div>

          {/* Short Personal Review / Note */}
          <div className="mt-3 flex items-center gap-2">
            <input
              type="text"
              value={reviewDraft}
              onChange={(e) => setReviewDraft(e.target.value)}
              onBlur={handleSaveReview}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveReview();
              }}
              placeholder="Ghi vài dòng cảm nhận sau khi gấp sách..."
              className="flex-1 rounded-lg border border-[#E0D2BC] bg-white px-3 py-1.5 text-xs text-[#241B14] placeholder:text-[#A4917C] focus:border-[#7A4B2A] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSaveReview}
              className="shrink-0 rounded-lg border border-[#D7C6AE] bg-[#F3EADD] px-2.5 py-1.5 text-[11px] font-medium text-[#5A3E2A] hover:bg-[#E9DAC5]"
            >
              {savedNotice ? 'Đã lưu ✓' : 'Lưu ghi chú'}
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-3 flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onReadAgain}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#3A2317] px-3.5 py-1.5 text-xs font-medium text-[#F7F1E5] transition hover:bg-[#52301E]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Đọc lại cuốn này
          </button>
          <button
            type="button"
            onClick={onUnmark}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D7C6AE] bg-white px-3 py-1.5 text-xs font-medium text-[#5A483A] transition hover:bg-[#F3EADD]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Chuyển lại đang đọc
          </button>
        </div>
      </div>
    </article>
  );
};

export const FinishedArchive: React.FC<FinishedArchiveProps> = ({
  allBooks,
  finishedBooks,
  progressMap,
  yearlyGoal,
  onChangeYearlyGoal,
  onOpenBook,
  onReadAgain,
  onUnmarkFinished,
  onUpdateBookMeta,
  onDeleteQuote,
  onToggleFlashcardMastered,
  onExportBackup,
  onImportBackup,
}) => {
  const [tab, setTab] = useState<JournalTab>('overview');
  const [now, setNow] = useState<number>(() => Date.now());
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [fcIdx, setFcIdx] = useState<number>(0);
  const [fcFlipped, setFcFlipped] = useState<boolean>(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const readingBooks = useMemo(
    () =>
      allBooks
        .filter((b) => {
          const p = progressMap[b.id];
          return p && !p.isFinished && (p.currentPage > 1 || p.lastReadAt !== null);
        })
        .sort(
          (a, b) =>
            (progressMap[b.id]?.lastReadAt || 0) -
            (progressMap[a.id]?.lastReadAt || 0)
        ),
    [allBooks, progressMap]
  );

  const favoriteCount = useMemo(
    () => allBooks.filter((b) => progressMap[b.id]?.isFavorite).length,
    [allBooks, progressMap]
  );

  const totalReadingSeconds = useMemo(
    () =>
      Object.values(progressMap).reduce(
        (sum, p) => sum + (p.readingSeconds || 0),
        0
      ),
    [progressMap]
  );

  const allQuotes = useMemo(() => {
    const list: Array<{
      book: BookItem;
      quote: NonNullable<BookProgress['quotes']>[number];
    }> = [];
    for (const book of allBooks) {
      const quotes = progressMap[book.id]?.quotes || [];
      for (const quote of quotes) {
        list.push({ book, quote });
      }
    }
    return list.sort((a, b) => b.quote.createdAt - a.quote.createdAt);
  }, [allBooks, progressMap]);

  const allFlashcards = useMemo(() => {
    const list: Array<{
      book: BookItem;
      card: NonNullable<BookProgress['flashcards']>[number];
    }> = [];
    for (const book of allBooks) {
      const cards = progressMap[book.id]?.flashcards || [];
      for (const card of cards) {
        list.push({ book, card });
      }
    }
    return list.sort((a, b) => Number(Boolean(a.card.mastered)) - Number(Boolean(b.card.mastered)));
  }, [allBooks, progressMap]);

  const readingStreak = useMemo(
    () => computeReadingStreak(progressMap),
    [progressMap]
  );

  const goalPct = Math.min(
    100,
    Math.round((finishedBooks.length / Math.max(1, yearlyGoal)) * 100)
  );

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const ok = onImportBackup(text);
      setBackupStatus(
        ok
          ? 'Khôi phục dữ liệu thành công!'
          : 'Tệp sao lưu không hợp lệ, vui lòng chọn file JSON đã xuất từ tủ sách.'
      );
    } catch {
      setBackupStatus('Không thể đọc tệp sao lưu.');
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E2D4BC] pb-3">
        {(
          [
            ['overview', `Tổng quan & Đang đọc (${readingBooks.length})`],
            ['finished', `Đã hoàn thành (${finishedBooks.length})`],
            ['flashcards', `Ôn tập Flashcard (${allFlashcards.length})`],
            ['quotes', `Trích dẫn & Sao lưu (${allQuotes.length})`],
          ] as [JournalTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === key
                ? 'bg-[#3A2317] text-[#F8E7C2] shadow-xs'
                : 'bg-[#F1E6D4] text-[#5C4430] hover:bg-[#E7D8C0]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW & CURRENTLY READING */}
      {tab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl border border-[#E2D4BF] bg-[#FCF8F1] p-3">
              <p className="text-[11px] text-[#7A6451]">Tổng sách trên kệ</p>
              <p className="mt-0.5 font-display text-2xl font-bold text-[#221A14]">
                {allBooks.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2D4BF] bg-[#FCF8F1] p-3">
              <p className="text-[11px] text-[#7A6451]">Đã hoàn thành</p>
              <p className="mt-0.5 font-display text-2xl font-bold text-[#1F4E3D]">
                {finishedBooks.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2D4BF] bg-[#FCF8F1] p-3">
              <p className="flex items-center gap-1 text-[11px] text-[#7A6451]">
                <Flame className="h-3.5 w-3.5 text-[#D4622A]" />
                Chuỗi đọc liên tiếp
              </p>
              <p className="mt-0.5 font-display text-2xl font-bold text-[#B84A1B]">
                {readingStreak} ngày
              </p>
            </div>
            <div className="rounded-xl border border-[#E2D4BF] bg-[#FCF8F1] p-3">
              <p className="flex items-center gap-1 text-[11px] text-[#7A6451]">
                <Clock className="h-3 w-3 text-[#9E5B24]" />
                Tổng giờ đọc · ♥ {favoriteCount}
              </p>
              <p className="mt-0.5 font-display text-2xl font-bold text-[#221A14]">
                {formatAccumulatedTime(totalReadingSeconds)}
              </p>
            </div>
          </div>

          {/* Yearly Reading Goal Card */}
          <div className="rounded-2xl border border-[#DFD2BE] bg-[#F5ECDC] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-[#8E4B22]" />
                <span className="font-display text-lg font-bold text-[#221A14]">
                  Mục tiêu đọc sách năm nay
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => onChangeYearlyGoal(Math.max(1, yearlyGoal - 1))}
                  className="h-6 w-6 rounded-md border border-[#D4C2A6] bg-white font-bold text-[#4A301F] hover:bg-[#EFE4D1]"
                >
                  −
                </button>
                <span className="min-w-[68px] text-center font-semibold text-[#3A2317]">
                  {finishedBooks.length} / {yearlyGoal} cuốn
                </span>
                <button
                  type="button"
                  onClick={() => onChangeYearlyGoal(Math.min(200, yearlyGoal + 1))}
                  className="h-6 w-6 rounded-md border border-[#D4C2A6] bg-white font-bold text-[#4A301F] hover:bg-[#EFE4D1]"
                >
                  +
                </button>
              </div>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#E3D5BF]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#C48B3B] to-[#24664B] transition-all duration-500"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>

          {/* Currently Reading Shelf */}
          <div>
            <h3 className="mb-2.5 font-display text-xl font-bold text-[#221A14]">
              Đang đọc gần đây
            </h3>
            {readingBooks.length === 0 ? (
              <div className="rounded-xl border border-[#DFD2BE] bg-[#FCF8F1] px-5 py-8 text-center text-xs text-[#7A6451]">
                Chưa có cuốn sách nào đang đọc dở. Hãy chọn một cuốn trên kệ để
                bắt đầu hành trình đọc nhé!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {readingBooks.map((book) => {
                  const p = progressMap[book.id];
                  const total = Math.max(1, p?.totalPages || book.totalPages);
                  const pct = Math.min(99, Math.round(((p?.currentPage || 1) / total) * 100));
                  return (
                    <div
                      key={book.id}
                      className="flex items-center gap-3 rounded-xl border border-[#E2D4BF] bg-[#FCF8F1] p-3"
                    >
                      <div
                        className="h-16 w-11 shrink-0 overflow-hidden rounded-[3px] shadow-xs"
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
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="truncate font-display text-base font-bold text-[#221A14]">
                          {book.title}
                        </h4>
                        <p className="truncate text-[11px] text-[#6B5B4E]">
                          Trang {p?.currentPage || 1} / {total} ·{' '}
                          {formatTimeSinceLastRead(p?.lastReadAt || null, now)}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E6DAC6]">
                            <div
                              className="h-full rounded-full bg-[#C48B3B]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono text-[10px] text-[#7A6451]">
                            {pct}%
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenBook(book, p?.bookmarkedPage || p?.currentPage)
                        }
                        className="shrink-0 rounded-lg bg-[#3A2317] px-2.5 py-1.5 text-[11px] font-medium text-[#F7E8C8] hover:bg-[#52301E]"
                      >
                        Đọc tiếp
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: FINISHED ARCHIVE */}
      {tab === 'finished' && (
        <>
          {finishedBooks.length === 0 ? (
            <div className="rounded-2xl border border-[#DFD2BE] bg-[#FCF8F1] px-6 py-14 text-center shadow-sm">
              <Award className="mx-auto h-11 w-11 text-[#B08D5B]" />
              <h3 className="mt-4 font-display text-2xl font-bold text-[#221A14]">
                Chưa có cuốn sách nào hoàn thành
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#6B5B4E]">
                Khi bạn đọc đến trang cuối cùng hoặc nhấn nút{' '}
                <strong>“Hoàn thành”</strong> trong trình đọc, cuốn sách sẽ
                được lưu trữ tại đây kèm thời gian hoàn thành, đánh giá sao và
                cảm nhận riêng.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {finishedBooks.map((book) => {
                const progress = progressMap[book.id];
                if (!progress) return null;
                return (
                  <FinishedBookCard
                    key={book.id}
                    book={book}
                    progress={progress}
                    now={now}
                    onReadAgain={() => onReadAgain(book)}
                    onUnmark={() => onUnmarkFinished(book.id)}
                    onUpdateMeta={(patch) => onUpdateBookMeta(book, patch)}
                  />
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 3: GLOBAL FLASHCARD REVIEW DECK */}
      {tab === 'flashcards' && (
        <div className="space-y-4">
          {allFlashcards.length === 0 ? (
            <div className="rounded-2xl border border-[#DFD2BE] bg-[#FCF8F1] px-6 py-14 text-center shadow-sm">
              <Layers className="mx-auto h-11 w-11 text-[#B08D5B]" />
              <h3 className="mt-4 font-display text-2xl font-bold text-[#221A14]">
                Chưa có thẻ Flashcard nào
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#6B5B4E]">
                Khi đang đọc sách, hãy nhấn nút <strong>“Học sách”</strong> hoặc
                bật <strong>“Chọn chữ”</strong> để bôi đen khái niệm hay trên
                trang và tạo thẻ ghi nhớ ôn tập tại đây.
              </p>
            </div>
          ) : (() => {
            const safeIdx = fcIdx % allFlashcards.length;
            const current = allFlashcards[safeIdx];
            const masteredTotal = allFlashcards.filter((x) => x.card.mastered).length;
            return (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2D4BF] bg-[#F3EADD] px-4 py-2.5 text-xs">
                  <span className="font-semibold text-[#3A2317]">
                    Thẻ {safeIdx + 1} / {allFlashcards.length} · Đã thuộc{' '}
                    {masteredTotal}/{allFlashcards.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenBook(current.book, current.card.page)}
                    className="font-medium text-[#7A4B2A] hover:underline"
                  >
                    {current.book.title} (Trang {current.card.page}) →
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setFcFlipped((f) => !f)}
                  className="flex min-h-[210px] w-full flex-col items-center justify-center rounded-2xl border-2 border-[#D2BA94] bg-white p-6 text-center shadow-sm transition hover:border-[#9E5B24]"
                >
                  <span className="mb-3 rounded-full bg-[#F3E9D8] px-3 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#7A5434]">
                    {fcFlipped
                      ? 'Mặt sau · Ý nghĩa / Bài học'
                      : 'Mặt trước · Khái niệm / Câu hỏi'}
                  </span>
                  <p className="max-w-xl font-serif text-lg leading-relaxed text-[#221A14]">
                    {fcFlipped ? current.card.back : current.card.front}
                  </p>
                  <span className="mt-4 text-xs italic text-[#9A856F]">
                    (Nhấn vào thẻ để lật xem đáp án)
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleFlashcardMastered(current.book, current.card.id, false);
                      setFcFlipped(false);
                      setFcIdx((i) => (i + 1) % allFlashcards.length);
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D8C5A8] bg-white py-2.5 text-xs font-medium text-[#6B4E37] hover:bg-[#F3EADD]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Cần ôn lại
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleFlashcardMastered(current.book, current.card.id, true);
                      setFcFlipped(false);
                      setFcIdx((i) => (i + 1) % allFlashcards.length);
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#24664B] py-2.5 text-xs font-semibold text-white hover:bg-[#1B503A]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Đã nhớ ✓
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* TAB 4: SAVED QUOTES & JSON BACKUP/RESTORE */}
      {tab === 'quotes' && (
        <div className="space-y-4">
          {/* Backup & Restore Card */}
          <div className="rounded-2xl border border-[#DFD2BE] bg-[#F5ECDC] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#221A14]">
                  Sao lưu & Khôi phục dữ liệu tủ sách
                </h3>
                <p className="text-xs text-[#6B5B4E]">
                  Xuất toàn bộ tiến độ đọc, bookmark, trích dẫn, đánh giá sao và
                  yêu thích ra tệp JSON để mang sang máy khác.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => {
                    onExportBackup();
                    setBackupStatus('Đã tải xuống tệp sao lưu JSON!');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#3A2317] px-3 py-1.5 text-xs font-medium text-[#F7E8C8] hover:bg-[#52301E]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Xuất sao lưu
                </button>
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9B496] bg-white px-3 py-1.5 text-xs font-medium text-[#4A301F] hover:bg-[#F3EADD]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Khôi phục
                </button>
              </div>
            </div>
            {backupStatus && (
              <p className="mt-2 text-xs font-medium text-[#1F5C45]">
                {backupStatus}
              </p>
            )}
          </div>

          {/* Quotes Collection */}
          <div>
            <h3 className="mb-2.5 flex items-center gap-2 font-display text-xl font-bold text-[#221A14]">
              <Quote className="h-4 w-4 text-[#9E5B24]" />
              Sổ Trích Dẫn Hay ({allQuotes.length})
            </h3>
            {allQuotes.length === 0 ? (
              <div className="rounded-xl border border-[#DFD2BE] bg-[#FCF8F1] px-5 py-10 text-center text-xs text-[#7A6451]">
                Chưa có trích dẫn nào được lưu. Khi đang đọc sách, hãy bấm nút{' '}
                <strong>“Trích dẫn”</strong> trên thanh công cụ để lưu lại câu
                văn tâm đắc nhé!
              </div>
            ) : (
              <div className="space-y-2.5">
                {allQuotes.map(({ book, quote }) => (
                  <blockquote
                    key={quote.id}
                    className="rounded-xl border border-[#E2D4BF] bg-[#FCF8F1] p-3.5 shadow-2xs"
                  >
                    <p className="font-serif text-sm italic leading-relaxed text-[#241B14]">
                      “{quote.text}”
                    </p>
                    {quote.note && (
                      <p className="mt-1.5 text-xs text-[#6B5B4E]">
                        Ghi chú: {quote.note}
                      </p>
                    )}
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7A6451]">
                      <span>
                        <strong>{book.title}</strong> — {book.author} · Trang{' '}
                        {quote.page}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenBook(book, quote.page)}
                          className="rounded-md bg-[#EFE4D1] px-2 py-0.5 font-medium text-[#4A301F] hover:bg-[#E4D3B8]"
                        >
                          Mở trang {quote.page}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteQuote(book, quote.id)}
                          className="rounded-md p-1 text-[#9B8570] hover:bg-[#F5E6E6] hover:text-[#8E2C2C]"
                          title="Xóa trích dẫn"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </blockquote>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
