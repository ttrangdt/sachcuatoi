import React, { useEffect, useState } from 'react';
import {
  BookMarked,
  Check,
  Download,
  GraduationCap,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { BookItem, BookProgress, FlashcardEntry } from '../types/book';

export type StudyTab = 'flashcards' | 'summaries' | 'pomodoro';

interface StudyDrawerProps {
  book: BookItem;
  progress: BookProgress;
  currentPage: number;
  activeChapterTitle: string;
  initialTab?: StudyTab;
  draftFlashcardFront?: string;
  onClearDraftFlashcard?: () => void;
  onJumpToPage: (page: number) => void;
  onUpdateProgress: (updater: (prev: BookProgress) => BookProgress) => void;
  // Pomodoro lifted state so timer persists when drawer closes
  pomoSecondsLeft: number;
  pomoRunning: boolean;
  pomoPresetMinutes: number;
  onSelectPomoPreset: (minutes: number) => void;
  onTogglePomoRunning: () => void;
  onResetPomo: () => void;
  onClose: () => void;
}

export function formatMmSs(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const StudyDrawer: React.FC<StudyDrawerProps> = ({
  book,
  progress,
  currentPage,
  activeChapterTitle,
  initialTab = 'flashcards',
  draftFlashcardFront = '',
  onClearDraftFlashcard,
  onJumpToPage,
  onUpdateProgress,
  pomoSecondsLeft,
  pomoRunning,
  pomoPresetMinutes,
  onSelectPomoPreset,
  onTogglePomoRunning,
  onResetPomo,
  onClose,
}) => {
  const [tab, setTab] = useState<StudyTab>(initialTab);

  // Flashcard state
  const [frontInput, setFrontInput] = useState(draftFlashcardFront);
  const [backInput, setBackInput] = useState('');
  const [reviewMode, setReviewMode] = useState(false);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  // Chapter summary state
  const chapterKey = activeChapterTitle || `Trang ${currentPage}`;
  const savedSummaries = progress.chapterSummaries || {};
  const [summaryDraft, setSummaryDraft] = useState(savedSummaries[chapterKey] || '');
  const [summarySavedToast, setSummarySavedToast] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (draftFlashcardFront) {
      setFrontInput(draftFlashcardFront);
      setTab('flashcards');
      setReviewMode(false);
    }
  }, [draftFlashcardFront]);

  useEffect(() => {
    setSummaryDraft(savedSummaries[chapterKey] || '');
  }, [chapterKey, savedSummaries]);

  const flashcards: FlashcardEntry[] = progress.flashcards || [];
  const masteredCount = flashcards.filter((c) => c.mastered).length;

  const handleAddFlashcard = () => {
    const f = frontInput.trim();
    const b = backInput.trim();
    if (!f || !b) return;
    onUpdateProgress((prev) => ({
      ...prev,
      flashcards: [
        {
          id: `fc-${Date.now()}`,
          page: currentPage,
          front: f,
          back: b,
          mastered: false,
          createdAt: Date.now(),
        },
        ...(prev.flashcards || []),
      ],
    }));
    setFrontInput('');
    setBackInput('');
    onClearDraftFlashcard?.();
  };

  const handleToggleMastered = (cardId: string, mastered: boolean) => {
    onUpdateProgress((prev) => ({
      ...prev,
      flashcards: (prev.flashcards || []).map((c) =>
        c.id === cardId ? { ...c, mastered } : c
      ),
    }));
  };

  const handleDeleteCard = (cardId: string) => {
    onUpdateProgress((prev) => ({
      ...prev,
      flashcards: (prev.flashcards || []).filter((c) => c.id !== cardId),
    }));
  };

  const handleSaveSummary = () => {
    const trimmed = summaryDraft.trim();
    onUpdateProgress((prev) => {
      const next = { ...(prev.chapterSummaries || {}) };
      if (trimmed) next[chapterKey] = trimmed;
      else delete next[chapterKey];
      return { ...prev, chapterSummaries: next };
    });
    setSummarySavedToast(true);
    window.setTimeout(() => setSummarySavedToast(false), 1600);
  };

  const handleExportMarkdownNotes = () => {
    const lines: string[] = [
      `# ${book.title}`,
      `- **Tác giả**: ${book.author}`,
      `- **Thể loại**: ${book.genre}${book.year ? ` (${book.year})` : ''}`,
      progress.rating ? `- **Đánh giá**: ${'★'.repeat(progress.rating)} (${progress.rating}/5)` : '',
      progress.review ? `- **Cảm nhận chung**: ${progress.review}` : '',
      '',
    ].filter(Boolean);

    const summaryEntries = Object.entries(progress.chapterSummaries || {});
    if (summaryEntries.length > 0) {
      lines.push('## Tóm tắt theo chương');
      for (const [ch, body] of summaryEntries) {
        lines.push(`### ${ch}`, body, '');
      }
    }

    const quotes = progress.quotes || [];
    if (quotes.length > 0) {
      lines.push('## Trích dẫn hay');
      for (const q of quotes) {
        lines.push(`> “${q.text}” — *Trang ${q.page}*`);
        if (q.note) lines.push(`- Ghi chú: ${q.note}`);
        lines.push('');
      }
    }

    if (flashcards.length > 0) {
      lines.push('## Thẻ ghi nhớ (Flashcards)');
      for (const fc of flashcards) {
        lines.push(`- **Hỏi / Khái niệm (tr. ${fc.page})**: ${fc.front}`);
        lines.push(`  - **Đáp / Bài học**: ${fc.back}${fc.mastered ? ' *(Đã thuộc ✓)*' : ''}`);
      }
      lines.push('');
    }

    const blob = new Blob([lines.join('\n')], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ghi-chep-${book.id}.md`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const safeReviewIdx =
    flashcards.length > 0 ? reviewIdx % flashcards.length : 0;
  const activeReviewCard = flashcards[safeReviewIdx];

  return (
    <aside className="absolute inset-y-0 right-0 z-40 flex w-80 sm:w-[410px] flex-col border-l border-[#C9B393]/30 bg-[#FAF5EC] text-[#221A14] shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#E3D5BF] bg-[#F3E9D8] px-4 py-3">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-[#7A4B2A]" />
          <div>
            <h2 className="font-display text-xl font-bold leading-tight">
              Góc Học Sách
            </h2>
            <p className="text-[11px] text-[#7A6451]">
              Flashcard · Tóm tắt chương · Pomodoro
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-[#6B5B4E] hover:bg-[#E7DAC3]"
          aria-label="Đóng Góc Học Sách"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 3 Study Mode Tabs */}
      <div className="grid grid-cols-3 gap-1 border-b border-[#E3D5BF] bg-[#F7F0E3] p-2">
        <button
          type="button"
          onClick={() => setTab('flashcards')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
            tab === 'flashcards'
              ? 'bg-[#3A2317] text-[#F8E7C2] shadow-xs'
              : 'text-[#5C4430] hover:bg-[#ECE0CB]'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Thẻ ({flashcards.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('summaries')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
            tab === 'summaries'
              ? 'bg-[#3A2317] text-[#F8E7C2] shadow-xs'
              : 'text-[#5C4430] hover:bg-[#ECE0CB]'
          }`}
        >
          <BookMarked className="h-3.5 w-3.5" />
          Tóm tắt ({Object.keys(savedSummaries).length})
        </button>
        <button
          type="button"
          onClick={() => setTab('pomodoro')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
            tab === 'pomodoro'
              ? 'bg-[#3A2317] text-[#F8E7C2] shadow-xs'
              : 'text-[#5C4430] hover:bg-[#ECE0CB]'
          }`}
        >
          <Timer className="h-3.5 w-3.5" />
          {pomoRunning ? formatMmSs(pomoSecondsLeft) : 'Tập trung'}
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* TAB 1: FLASHCARDS */}
        {tab === 'flashcards' && (
          <>
            {flashcards.length > 0 && (
              <div className="flex items-center justify-between rounded-xl border border-[#E2D4BF] bg-[#F3E9D8] px-3 py-2 text-xs">
                <span className="text-[#5A4432]">
                  Đã thuộc: <strong>{masteredCount}/{flashcards.length}</strong> thẻ
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setReviewMode((m) => !m);
                    setCardFlipped(false);
                  }}
                  className="rounded-lg bg-[#7A4B2A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#61391E]"
                >
                  {reviewMode ? '← Quay lại tạo thẻ' : 'Ôn tập lật thẻ'}
                </button>
              </div>
            )}

            {reviewMode && activeReviewCard ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] text-[#7A6451]">
                  <span>
                    Thẻ {safeReviewIdx + 1} / {flashcards.length} · Trang{' '}
                    {activeReviewCard.page}
                  </span>
                  {activeReviewCard.mastered && (
                    <span className="rounded-full bg-[#1F5C45]/15 px-2 py-0.5 font-semibold text-[#1F5C45]">
                      Đã thuộc ✓
                    </span>
                  )}
                </div>

                {/* Click-to-flip study card */}
                <button
                  type="button"
                  onClick={() => setCardFlipped((f) => !f)}
                  className="flex min-h-[190px] w-full flex-col items-center justify-center rounded-2xl border-2 border-[#D2BA94] bg-white p-5 text-center shadow-md transition hover:border-[#9E5B24]"
                >
                  <span className="mb-2 rounded-full bg-[#F3E9D8] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#7A5434]">
                    {cardFlipped ? 'Mặt sau · Ý nghĩa / Bài học' : 'Mặt trước · Khái niệm / Câu hỏi'}
                  </span>
                  <p className="font-serif text-base leading-relaxed text-[#221A14]">
                    {cardFlipped ? activeReviewCard.back : activeReviewCard.front}
                  </p>
                  <span className="mt-4 text-[10.5px] italic text-[#9A856F]">
                    (Nhấn vào thẻ để lật mặt)
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleToggleMastered(activeReviewCard.id, false);
                      setCardFlipped(false);
                      setReviewIdx((i) => (i + 1) % flashcards.length);
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D8C5A8] bg-white py-2 text-xs font-medium text-[#6B4E37] hover:bg-[#F3EADD]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Cần ôn lại
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleToggleMastered(activeReviewCard.id, true);
                      setCardFlipped(false);
                      setReviewIdx((i) => (i + 1) % flashcards.length);
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#24664B] py-2 text-xs font-semibold text-white hover:bg-[#1B503A]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Đã nhớ ✓
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Create Flashcard Form */}
                <div className="space-y-2 rounded-xl border border-[#E2D4BF] bg-[#F5ECDC] p-3">
                  <p className="text-[11px] font-semibold text-[#5C412B]">
                    Tạo thẻ ghi nhớ mới (Trang {currentPage})
                  </p>
                  <input
                    type="text"
                    value={frontInput}
                    onChange={(e) => setFrontInput(e.target.value)}
                    placeholder="Mặt trước: Khái niệm, câu hỏi, từ vựng, nhân vật..."
                    className="w-full rounded-lg border border-[#D8C7AE] bg-white px-3 py-2 text-xs text-[#221A14] placeholder:text-[#A5937F] focus:border-[#7A4B2A] focus:outline-none"
                  />
                  <textarea
                    rows={3}
                    value={backInput}
                    onChange={(e) => setBackInput(e.target.value)}
                    placeholder="Mặt sau: Giải thích, bài học rút ra, hoặc ý nghĩa..."
                    className="w-full rounded-lg border border-[#D8C7AE] bg-white px-3 py-2 text-xs text-[#221A14] placeholder:text-[#A5937F] focus:border-[#7A4B2A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddFlashcard}
                    disabled={!frontInput.trim() || !backInput.trim()}
                    className="w-full rounded-lg bg-[#3A2317] py-2 text-xs font-semibold text-[#F7E8C8] transition hover:bg-[#52301E] disabled:opacity-45"
                  >
                    + Thêm vào bộ thẻ học
                  </button>
                </div>

                {/* Existing cards list */}
                {flashcards.length === 0 ? (
                  <p className="rounded-xl bg-[#F2E9DA] p-4 text-center text-xs italic text-[#7A6451]">
                    Chưa có thẻ ghi nhớ nào. Mẹo: Bật nút{' '}
                    <strong>“Chọn chữ”</strong> trên thanh công cụ để bôi đen
                    ngay trên trang sách và tạo thẻ cực nhanh!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {flashcards.map((fc) => (
                      <div
                        key={fc.id}
                        className="rounded-xl border border-[#E2D4BF] bg-white p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-[#241B14]">
                            {fc.front}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleDeleteCard(fc.id)}
                            className="shrink-0 rounded p-1 text-[#9B8570] hover:bg-[#F5E6E6] hover:text-[#8E2C2C]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                        <p className="mt-1 font-serif text-xs text-[#5A483A]">
                          {fc.back}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[10.5px]">
                          <button
                            type="button"
                            onClick={() => {
                              onJumpToPage(fc.page);
                              onClose();
                            }}
                            className="font-medium text-[#7A4B2A] hover:underline"
                          >
                            Trang {fc.page}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleMastered(fc.id, !fc.mastered)
                            }
                            className={`rounded-full px-2 py-0.5 font-medium ${
                              fc.mastered
                                ? 'bg-[#1F5C45]/15 text-[#1F5C45]'
                                : 'bg-[#F1E6D4] text-[#7A6451]'
                            }`}
                          >
                            {fc.mastered ? 'Đã thuộc ✓' : 'Đang ôn'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* TAB 2: CHAPTER SUMMARIES & MARKDOWN EXPORT */}
        {tab === 'summaries' && (
          <>
            <div className="space-y-2 rounded-xl border border-[#E2D4BF] bg-[#F5ECDC] p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-bold text-[#3A2317]">
                  Chương hiện tại: {chapterKey}
                </p>
                {summarySavedToast && (
                  <span className="text-[11px] font-semibold text-[#1F5C45]">
                    Đã lưu ✓
                  </span>
                )}
              </div>
              <textarea
                rows={5}
                value={summaryDraft}
                onChange={(e) => setSummaryDraft(e.target.value)}
                placeholder="Ghi lại ý chính, bài học quan trọng, sơ đồ nhân vật hoặc câu hỏi suy ngẫm của chương này..."
                className="w-full rounded-lg border border-[#D8C7AE] bg-white px-3 py-2 font-serif text-xs leading-relaxed text-[#221A14] placeholder:text-[#A5937F] focus:border-[#7A4B2A] focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveSummary}
                  className="flex-1 rounded-lg bg-[#3A2317] py-2 text-xs font-semibold text-[#F7E8C8] hover:bg-[#52301E]"
                >
                  Lưu tóm tắt chương
                </button>
                <button
                  type="button"
                  onClick={handleExportMarkdownNotes}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#C9B393] bg-white px-3 py-2 text-xs font-medium text-[#4A301F] hover:bg-[#F3EADD]"
                  title="Xuất toàn bộ tóm tắt, trích dẫn và flashcard của cuốn sách ra file Markdown (.md)"
                >
                  <Download className="h-3.5 w-3.5" />
                  Xuất .md
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7A6451]">
                Các chương đã tóm tắt ({Object.keys(savedSummaries).length})
              </p>
              {Object.keys(savedSummaries).length === 0 ? (
                <p className="rounded-xl bg-[#F2E9DA] p-4 text-center text-xs italic text-[#7A6451]">
                  Viết vài dòng tóm tắt sau mỗi chương giúp ghi nhớ sâu gấp 3
                  lần và dễ xuất thành sổ ghi chép Markdown bất cứ lúc nào.
                </p>
              ) : (
                Object.entries(savedSummaries).map(([title, content]) => (
                  <div
                    key={title}
                    className="rounded-xl border border-[#E2D4BF] bg-white p-3"
                  >
                    <p className="text-xs font-bold text-[#3A2317]">{title}</p>
                    <p className="mt-1 whitespace-pre-wrap font-serif text-xs leading-relaxed text-[#4A3B30]">
                      {content}
                    </p>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {/* TAB 3: POMODORO FOCUS TIMER */}
        {tab === 'pomodoro' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#DFD0B8] bg-white p-6 text-center shadow-xs">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[#8A6F52]">
                Đồng hồ đọc sâu (Pomodoro)
              </p>
              <p className="mt-2 font-mono text-5xl font-bold tracking-wider text-[#2B1B12]">
                {formatMmSs(pomoSecondsLeft)}
              </p>
              <p className="mt-1 text-xs text-[#7A6451]">
                {pomoRunning
                  ? 'Đang trong phiên tập trung — tắt thông báo để đọc trọn vẹn nhé!'
                  : 'Chọn thời lượng và bắt đầu phiên học sách yên tĩnh.'}
              </p>

              <div className="mt-5 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onTogglePomoRunning}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#3A2317] px-5 py-2.5 text-xs font-semibold text-[#F7E8C8] shadow-xs hover:bg-[#52301E]"
                >
                  {pomoRunning ? (
                    <>
                      <Pause className="h-4 w-4" />
                      Tạm dừng
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Bắt đầu
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onResetPomo}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8C5A8] bg-[#FAF5EC] px-4 py-2.5 text-xs font-medium text-[#5A4432] hover:bg-[#EFE4D1]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Đặt lại
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { mins: 25, label: '25 phút', sub: 'Đọc sâu' },
                { mins: 50, label: '50 phút', sub: 'Chuyên sâu' },
                { mins: 5, label: '5 phút', sub: 'Nghỉ mắt' },
              ].map((opt) => (
                <button
                  key={opt.mins}
                  type="button"
                  onClick={() => onSelectPomoPreset(opt.mins)}
                  className={`rounded-xl border p-2.5 text-center transition ${
                    pomoPresetMinutes === opt.mins
                      ? 'border-[#7A4B2A] bg-[#F1E4CE] text-[#2B1B12] font-semibold'
                      : 'border-[#E2D4BF] bg-white text-[#5C4838] hover:bg-[#F7F0E3]'
                  }`}
                >
                  <p className="text-xs font-bold">{opt.label}</p>
                  <p className="text-[10px] opacity-75">{opt.sub}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
