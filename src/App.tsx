import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Feather, Plus, Search, X } from 'lucide-react';
import { DEFAULT_BOOKS } from './data/defaultBooks';
import { BookItem, BookProgress, PaperTheme, ReaderFontId } from './types/book';
import {
  deleteCustomPdfBlob,
  exportLibraryBackup,
  getOrCreateProgress,
  loadAllProgress,
  loadCustomBooks,
  loadPrefs,
  parseLibraryBackup,
  saveAllProgress,
  saveCustomBooks,
  saveCustomPdfBlob,
  savePrefs,
} from './utils/storage';
import { loadPdfDocument } from './utils/pdfEngine';
import { Bookshelf } from './components/Bookshelf';
import { BookReader } from './components/BookReader';
import { FinishedArchive } from './components/FinishedArchive';
import { LibrarySearchModal } from './components/LibrarySearchModal';
import {
  AmbientForegroundParticles,
  AmbientRoomEffects,
  PullChainSwitch,
  RoomMood,
  getLocalTimeMood,
} from './components/AmbientRoomEffects';

const SPINE_PALETTE = [
  { bg: '#2B423D', accent: '#D4A857', text: '#F5EAD6' },
  { bg: '#851A2E', accent: '#F4D36A', text: '#F7DC88' },
  { bg: '#1E2A38', accent: '#C5D1DD', text: '#F0F4F8' },
  { bg: '#4E5D4E', accent: '#E2D4B7', text: '#F7F5EE' },
  { bg: '#5B4636', accent: '#E0C08D', text: '#FAF4EA' },
];

export default function App() {
  const [customBooks, setCustomBooks] = useState<BookItem[]>(() =>
    loadCustomBooks()
  );
  const [progressMap, setProgressMap] = useState<Record<string, BookProgress>>(
    () => loadAllProgress()
  );
  const [prefs, setPrefs] = useState(() => loadPrefs());

  // Automatically initialized from local time of day!
  const [roomMood, setRoomMood] = useState<RoomMood>(() => getLocalTimeMood());
  const [showJournal, setShowJournal] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [focusBookRequest, setFocusBookRequest] = useState<{
    bookId: string;
    nonce: number;
  } | null>(null);

  const [activeBook, setActiveBook] = useState<{
    book: BookItem;
    startPage?: number;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const allBooks = useMemo(
    () => [...DEFAULT_BOOKS, ...customBooks],
    [customBooks]
  );

  useEffect(() => {
    saveAllProgress(progressMap);
  }, [progressMap]);

  useEffect(() => {
    savePrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    saveCustomBooks(customBooks);
  }, [customBooks]);

  const updateBookProgress = (
    book: BookItem,
    updater: (prev: BookProgress) => BookProgress
  ) => {
    setProgressMap((prevMap) => {
      const current = getOrCreateProgress(prevMap, book);
      const updated = updater(current);
      return { ...prevMap, [book.id]: updated };
    });
  };

  const handleCycleMood = () => {
    const order: RoomMood[] = ['morning', 'golden', 'evening'];
    setRoomMood((cur) => order[(order.indexOf(cur) + 1) % order.length]);
  };

  const handleStartReading = useCallback((book: BookItem, startPage?: number) => {
    setShowJournal(false);
    setShowSearch(false);
    setActiveBook({ book, startPage });
  }, []);

  const handleLocateOnShelf = useCallback((bookId: string) => {
    setShowJournal(false);
    setShowSearch(false);
    setFocusBookRequest({ bookId, nonce: Date.now() });
  }, []);

  const handleToggleFavorite = useCallback((book: BookItem) => {
    setProgressMap((prevMap) => {
      const current = getOrCreateProgress(prevMap, book);
      return {
        ...prevMap,
        [book.id]: {
          ...current,
          isFavorite: !current.isFavorite,
        },
      };
    });
  }, []);

  const handleExportBackup = useCallback(() => {
    const json = exportLibraryBackup(progressMap, prefs);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sachcuatoi-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [progressMap, prefs]);

  const handleImportBackup = useCallback((rawText: string): boolean => {
    const parsed = parseLibraryBackup(rawText);
    if (!parsed) return false;
    setProgressMap(parsed.progressMap);
    setPrefs(parsed.prefs);
    return true;
  }, []);

  // Global Ctrl+K shortcut on bookshelf to open Library Search
  useEffect(() => {
    if (activeBook) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowSearch((s) => !s);
        setShowJournal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeBook]);

  const handleAddBookClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const id = `custom-${Date.now()}`;
      const cleanTitle = file.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ');
      const palette = SPINE_PALETTE[allBooks.length % SPINE_PALETTE.length];

      await saveCustomPdfBlob(id, arrayBuffer);

      const newBook: BookItem = {
        id,
        title: cleanTitle,
        author: 'Sách cá nhân',
        genre: 'Tài liệu PDF',
        description: `Tệp sách được thêm từ thiết bị của bạn (${file.name}).`,
        isCustom: true,
        spineColor: palette.bg,
        spineAccent: palette.accent,
        spineTextColor: palette.text,
        totalPages: 1,
        addedAt: Date.now(),
      };

      try {
        const doc = await loadPdfDocument(newBook);
        newBook.totalPages = doc.numPages;
      } catch {
        // fallback
      }

      setCustomBooks((prev) => [...prev, newBook]);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteCustomBook = useCallback(async (bookId: string) => {
    await deleteCustomPdfBlob(bookId);
    setCustomBooks((prev) => prev.filter((b) => b.id !== bookId));
    setProgressMap((prev) => {
      const copy = { ...prev };
      delete copy[bookId];
      return copy;
    });
  }, []);

  const finishedBooks = useMemo(
    () => allBooks.filter((b) => progressMap[b.id]?.isFinished),
    [allBooks, progressMap]
  );

  // Most recently read unfinished book for 1-click "Đọc tiếp" dock
  const lastReadingEntry = useMemo(() => {
    let best: { book: BookItem; progress: BookProgress } | null = null;
    for (const book of allBooks) {
      const p = progressMap[book.id];
      if (!p || p.isFinished || !p.lastReadAt) continue;
      if (!best || (p.lastReadAt || 0) > (best.progress.lastReadAt || 0)) {
        best = { book, progress: p };
      }
    }
    return best;
  }, [allBooks, progressMap]);

  const isEvening = roomMood === 'evening';

  return (
    <div className="relative h-dvh overflow-hidden flex flex-col">
      {/* Unified Library Room Background (paused when fullscreen reader is open) */}
      {!activeBook && <AmbientRoomEffects mood={roomMood} />}

      {/* Foreground Seasonal / Night Living Particles (Sakura / Maple Leaves / Fireflies) */}
      {!activeBook && <AmbientForegroundParticles mood={roomMood} />}

      {/* Physical Brass Pull-Chain Switch in Top-Left Corner (replaces 3 buttons!) */}
      {!activeBook && (
        <PullChainSwitch mood={roomMood} onPull={handleCycleMood} />
      )}

      {/* Minimal Floating Top-Right Leather Reading Journal & Add PDF Icon (replaces generic tabs!) */}
      {!activeBook && (
        <div className="fixed top-3 right-3 sm:right-5 z-40 flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            onChange={handleUploadPdf}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => {
              setShowSearch(true);
              setShowJournal(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-medium shadow-md backdrop-blur-md transition hover:scale-105 ${
              isEvening
                ? 'border-[#E5C16C]/35 bg-[#241A13]/85 text-[#F6E2B3]'
                : 'border-[#C9B79B] bg-[#FAF6EE]/88 text-[#463222]'
            }`}
            title="Tìm kiếm & lọc sách trên kệ (Ctrl+K)"
          >
            <Search className="h-3.5 w-3.5 text-[#C48B3B]" />
            <span className="hidden sm:inline font-serif">Tìm sách</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-md backdrop-blur-md transition hover:scale-105 ${
              isEvening
                ? 'border-[#E5C16C]/35 bg-[#241A13]/85 text-[#F6E2B3]'
                : 'border-[#C9B79B] bg-[#FAF6EE]/88 text-[#463222]'
            }`}
            title="Thêm sách PDF mới"
            aria-label="Thêm sách PDF mới"
          >
            <Plus className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowJournal(true)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-medium shadow-md backdrop-blur-md transition hover:scale-105 ${
              isEvening
                ? 'border-[#E5C16C]/40 bg-[#2C1E14]/90 text-[#F7E4B6]'
                : 'border-[#C9B79B] bg-[#FAF6EE]/90 text-[#3F2C1E]'
            }`}
            title="Mở Sổ Nhật Ký Đọc Sách"
          >
            <Feather className="h-3.5 w-3.5 text-[#C48B3B]" />
            <span className="hidden sm:inline font-serif">Nhật ký đọc</span>
            {finishedBooks.length > 0 && (
              <span className="rounded-full bg-[#24664B] px-1.5 py-0.2 text-[10px] font-bold text-white">
                {finishedBooks.length}
              </span>
            )}
          </button>
        </div>
      )}

      {/* Full-Screen Built-In 3-Cabinet Library Wall */}
      <main
        className={`relative z-10 flex flex-1 min-h-0 w-full flex-col pt-1 sm:pt-2 pb-0 ${
          activeBook ? 'pointer-events-none' : ''
        }`}
        style={{ visibility: activeBook ? 'hidden' : 'visible' }}
      >
        <Bookshelf
          books={allBooks}
          progressMap={progressMap}
          roomMood={roomMood}
          focusBookRequest={focusBookRequest}
          onOpenBook={handleStartReading}
          onToggleFavorite={handleToggleFavorite}
          onDeleteCustomBook={handleDeleteCustomBook}
          onAddBookClick={handleAddBookClick}
        />
      </main>

      {/* Cozy 1-Click "Đọc tiếp" Mini-Dock at bottom-left when a book is in progress */}
      {!activeBook && lastReadingEntry && (
        <button
          type="button"
          onClick={() =>
            handleStartReading(
              lastReadingEntry.book,
              lastReadingEntry.progress.bookmarkedPage ||
                lastReadingEntry.progress.currentPage
            )
          }
          className={`fixed bottom-8 sm:bottom-10 left-3 sm:left-5 z-30 hidden sm:inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs shadow-lg backdrop-blur-md transition hover:scale-[1.03] ${
            isEvening
              ? 'border-[#E5C16C]/35 bg-[#221711]/88 text-[#F7E5BC]'
              : 'border-[#C9B79B] bg-[#FAF5EA]/90 text-[#3B281B]'
          }`}
          title={`Tiếp tục đọc ${lastReadingEntry.book.title}`}
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#C48B3B]" />
          <span className="max-w-[180px] truncate font-medium">
            Đọc tiếp: {lastReadingEntry.book.title}
          </span>
          <span className="rounded-full bg-[#C48B3B]/20 px-1.5 py-0.5 font-mono text-[10px]">
            tr. {lastReadingEntry.progress.currentPage}
          </span>
        </button>
      )}

      {/* Cozy Library Wooden Baseboard & Floor */}
      <div
        className={`${
          isEvening
            ? 'room-floor-evening border-[#160F0B]'
            : 'room-floor-day border-[#5B3B25]'
        } relative z-20 h-5 sm:h-7 shrink-0 w-full border-t transition-colors duration-700`}
      />

      {/* Bespoke Leather-Bound Reading Journal Modal (for Finished Books Archive & Reading Stats) */}
      {showJournal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setShowJournal(false)}
        >
          <div
            className="relative flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-4 border-[#5C3D28] bg-[#FAF4E8] text-[#241B14] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E2D4BC] bg-[#F2E8D5] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-5 w-5 text-[#7A4B2A]" />
                <h2 className="font-display text-2xl font-bold">
                  Sổ Nhật Ký Đọc Sách
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowJournal(false)}
                className="rounded-lg p-1.5 text-[#6B5A4C] hover:bg-[#E5D7BF]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <FinishedArchive
                allBooks={allBooks}
                finishedBooks={finishedBooks}
                progressMap={progressMap}
                yearlyGoal={prefs.yearlyGoal || 12}
                onChangeYearlyGoal={(yearlyGoal) =>
                  setPrefs((p) => ({ ...p, yearlyGoal }))
                }
                onOpenBook={handleStartReading}
                onReadAgain={(book) => handleStartReading(book, 1)}
                onUnmarkFinished={(bookId) => {
                  const target = allBooks.find((b) => b.id === bookId);
                  if (!target) return;
                  updateBookProgress(target, (prev) => ({
                    ...prev,
                    isFinished: false,
                    finishedAt: null,
                  }));
                }}
                onUpdateBookMeta={(book, patch) => {
                  updateBookProgress(book, (prev) => ({
                    ...prev,
                    ...patch,
                  }));
                }}
                onDeleteQuote={(book, quoteId) => {
                  updateBookProgress(book, (prev) => ({
                    ...prev,
                    quotes: (prev.quotes || []).filter((q) => q.id !== quoteId),
                  }));
                }}
                onToggleFlashcardMastered={(book, cardId, mastered) => {
                  updateBookProgress(book, (prev) => ({
                    ...prev,
                    flashcards: (prev.flashcards || []).map((c) =>
                      c.id === cardId ? { ...c, mastered } : c
                    ),
                  }));
                }}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
              />
            </div>
          </div>
        </div>
      )}

      {/* Library Search, Filter & Jump Palette (Ctrl+K) */}
      {showSearch && !activeBook && (
        <LibrarySearchModal
          books={allBooks}
          progressMap={progressMap}
          onClose={() => setShowSearch(false)}
          onLocateOnShelf={handleLocateOnShelf}
          onOpenBook={handleStartReading}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      {/* Full Realistic Reflow Book Reader */}
      {activeBook && (
        <BookReader
          book={activeBook.book}
          progress={getOrCreateProgress(progressMap, activeBook.book)}
          paperTheme={prefs.paperTheme}
          fontSize={prefs.fontSize}
          fontFamily={prefs.fontFamily || 'newsreader'}
          onChangeFontSize={(fontSize) =>
            setPrefs((p) => ({ ...p, fontSize }))
          }
          onChangeFontFamily={(fontFamily: ReaderFontId) =>
            setPrefs((p) => ({ ...p, fontFamily }))
          }
          onChangePaperTheme={(paperTheme: PaperTheme) =>
            setPrefs((p) => ({ ...p, paperTheme }))
          }
          onUpdateProgress={(updater) =>
            updateBookProgress(activeBook.book, updater)
          }
          onClose={() => setActiveBook(null)}
          initialPage={activeBook.startPage}
        />
      )}
    </div>
  );
}
