import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PageFlip } from 'page-flip/dist/js/page-flip.module.js';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  GraduationCap,
  Highlighter,
  Layers,
  List,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Plus,
  Quote,
  Search,
  Sparkles,
  Sun,
  Timer,
  Trash2,
  X,
  BookOpen,
} from 'lucide-react';
import {
  BookItem,
  BookProgress,
  BookTextData,
  BookmarkStyleId,
  PaperTheme,
  ReaderFontId,
} from '../types/book';
import { StudyDrawer, StudyTab, formatMmSs } from './StudyDrawer';
import {
  getBookCoverUrl,
  loadPdfDocument,
  renderPageToDataUrl,
} from '../utils/pdfEngine';
import {
  PageBlock,
  loadBookTextData,
  paginateBookText,
} from '../utils/bookPagination';
import {
  BOOKMARK_STYLES,
  DecorativeBookmark,
} from './DecorativeBookmark';
import { formatReadingDuration } from '../utils/timeFormat';

interface BookReaderProps {
  book: BookItem;
  progress: BookProgress;
  paperTheme: PaperTheme;
  fontSize: number;
  fontFamily: ReaderFontId;
  onChangeFontSize: (size: number) => void;
  onChangeFontFamily: (font: ReaderFontId) => void;
  onChangePaperTheme: (theme: PaperTheme) => void;
  onUpdateProgress: (updater: (prev: BookProgress) => BookProgress) => void;
  onClose: () => void;
  initialPage?: number;
}

const READER_FONT_OPTIONS: Array<{
  id: ReaderFontId;
  label: string;
  desc: string;
  css: string;
}> = [
  {
    id: 'newsreader',
    label: 'Newsreader',
    desc: 'Sách in cổ điển (Mặc định)',
    css: '"Newsreader", Georgia, serif',
  },
  {
    id: 'lora',
    label: 'Lora',
    desc: 'Văn học mềm mại, êm mắt',
    css: '"Lora", Georgia, serif',
  },
  {
    id: 'merriweather',
    label: 'Merriweather',
    desc: 'Nét đậm rõ, đọc lâu không mỏi',
    css: '"Merriweather", Georgia, serif',
  },
  {
    id: 'be-vietnam',
    label: 'Be Vietnam Pro',
    desc: 'Hiện đại, không chân sắc nét',
    css: '"Be Vietnam Pro", system-ui, sans-serif',
  },
  {
    id: 'cormorant',
    label: 'Cormorant',
    desc: 'Thanh mảnh, cổ điển nghệ thuật',
    css: '"Cormorant Garamond", Georgia, serif',
  },
];

const THEME_VARS: Record<
  PaperTheme,
  {
    label: string;
    backdrop: string;
    pageBg: string;
    bodyColor: string;
    mutedColor: string;
    headingColor: string;
  }
> = {
  cream: {
    label: 'Kem ấm',
    backdrop: 'bg-[#231912]',
    pageBg: '#FCF8EE',
    bodyColor: '#2C221A',
    mutedColor: '#7C6A58',
    headingColor: '#3A2317',
  },
  white: {
    label: 'Trắng sáng',
    backdrop: 'bg-[#1D1E22]',
    pageBg: '#FFFFFF',
    bodyColor: '#1F2329',
    mutedColor: '#6A717C',
    headingColor: '#14171C',
  },
  sepia: {
    label: 'Giấy cổ',
    backdrop: 'bg-[#2C1E14]',
    pageBg: '#F3E5CA',
    bodyColor: '#362617',
    mutedColor: '#7A5E42',
    headingColor: '#4C2C16',
  },
  night: {
    label: 'Đèn đêm',
    backdrop: 'bg-[#0B0C14]',
    pageBg: '#171822',
    bodyColor: '#CFC9BE',
    mutedColor: '#847E90',
    headingColor: '#F3D89B',
  },
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildAchillesCoverSvgHtml(): string {
  return `
    <svg viewBox="0 0 320 480" style="width:100%;height:100%;display:block;" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="acBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#9C2338"/><stop offset="50%" stop-color="#851A2E"/><stop offset="100%" stop-color="#6B1224"/>
        </linearGradient>
        <pattern id="acWaves" width="48" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 12 Q12 2 24 12 T48 12" fill="none" stroke="#D96B7C" stroke-width="1.2" opacity="0.45"/>
          <path d="M0 18 Q12 8 24 18 T48 18" fill="none" stroke="#E58997" stroke-width="0.9" opacity="0.35"/>
        </pattern>
        <linearGradient id="acGold" x1="0.15" y1="0.05" x2="0.85" y2="0.95">
          <stop offset="0%" stop-color="#FCE786"/><stop offset="30%" stop-color="#E7BD49"/><stop offset="65%" stop-color="#C9962B"/><stop offset="100%" stop-color="#D8AA3F"/>
        </linearGradient>
      </defs>
      <rect width="320" height="480" fill="url(#acBg)"/>
      <rect width="320" height="480" fill="url(#acWaves)"/>
      <text x="160" y="36" text-anchor="middle" fill="#F4D36A" font-size="11" font-weight="700" letter-spacing="2.2" font-family="Be Vietnam Pro,sans-serif">#1 NEW YORK TIMES BESTSELLER</text>
      <path d="M92 220 C92 200 135 198 148 228 L151 285 C151 294 169 294 169 285 L172 228 C185 198 228 200 228 220 L226 355 L94 355 Z" fill="#1C1610"/>
      <path fill-rule="evenodd" d="M160 66 C92 66 56 122 56 196 C56 266 64 342 74 378 C78 390 100 392 128 386 L132 332 C120 326 112 314 112 296 L110 264 C98 258 92 246 94 232 C96 214 114 205 132 212 C144 216 148 228 148 242 L148 282 C148 292 172 292 172 282 L172 242 C172 228 176 216 188 212 C206 205 224 214 226 232 C228 246 222 258 210 264 L208 296 C208 314 200 326 188 332 L192 386 C220 392 242 390 246 378 C256 342 264 266 264 196 C264 122 228 66 160 66 Z" fill="url(#acGold)"/>
      <text x="160" y="112" text-anchor="middle" fill="#24190C" font-size="30" font-style="italic" font-family="Cormorant Garamond,Georgia,serif">The</text>
      <text x="160" y="151" text-anchor="middle" fill="#23180B" font-size="33" font-weight="600" letter-spacing="2.2" font-family="Newsreader,Georgia,serif">SONG OF</text>
      <text x="160" y="190" text-anchor="middle" fill="#23180B" font-size="35" font-weight="600" letter-spacing="2.8" font-family="Newsreader,Georgia,serif">ACHILLES</text>
      <text x="160" y="394" text-anchor="middle" fill="#F4D36A" font-size="9.5" font-weight="600" letter-spacing="2.2" font-family="Be Vietnam Pro,sans-serif">A NOVEL · TRƯỜNG CA ACHILLES</text>
      <text x="160" y="436" text-anchor="middle" fill="#F4D36A" font-size="21" font-weight="600" letter-spacing="4" font-family="Newsreader,Georgia,serif">MADELINE MILLER</text>
    </svg>
  `;
}

export const BookReader: React.FC<BookReaderProps> = ({
  book,
  progress,
  paperTheme,
  fontSize,
  fontFamily,
  onChangeFontSize,
  onChangeFontFamily,
  onChangePaperTheme,
  onUpdateProgress,
  onClose,
  initialPage,
}) => {
  const startPage =
    initialPage || progress.bookmarkedPage || progress.currentPage || 1;

  const [currentPage, setCurrentPage] = useState<number>(startPage);
  const [bookText, setBookText] = useState<BookTextData | null>(null);
  const [scannedPdfPages, setScannedPdfPages] = useState<number>(0);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const isMobile = viewport.w < 860;

  const [showToc, setShowToc] = useState<boolean>(false);
  const [showBookmarkPanel, setShowBookmarkPanel] = useState<boolean>(false);
  const [showSearchPanel, setShowSearchPanel] = useState<boolean>(false);
  const [showQuotePanel, setShowQuotePanel] = useState<boolean>(false);
  const [showStudyPanel, setShowStudyPanel] = useState<boolean>(false);
  const [showFontMenu, setShowFontMenu] = useState<boolean>(false);
  const [studyInitialTab, setStudyInitialTab] = useState<StudyTab>('flashcards');
  const [draftFlashcardFront, setDraftFlashcardFront] = useState<string>('');
  const [selectMode, setSelectMode] = useState<boolean>(false);
  const [selectionPopover, setSelectionPopover] = useState<{
    text: string;
    x: number;
    y: number;
  } | null>(null);
  const [copiedToast, setCopiedToast] = useState<boolean>(false);

  // Pomodoro state (only ticks when user explicitly presses Start!)
  const [pomoPresetMinutes, setPomoPresetMinutes] = useState<number>(25);
  const [pomoSecondsLeft, setPomoSecondsLeft] = useState<number>(25 * 60);
  const [pomoRunning, setPomoRunning] = useState<boolean>(false);
  const [pomoFinishedToast, setPomoFinishedToast] = useState<boolean>(false);

  const [inBookQuery, setInBookQuery] = useState<string>('');
  const [quoteText, setQuoteText] = useState<string>('');
  const [quoteNote, setQuoteNote] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [selectedStyle, setSelectedStyle] = useState<BookmarkStyleId>(
    progress.bookmarkStyle || 'mystic-moon'
  );
  const [bookmarkNote, setBookmarkNote] = useState<string>('');
  const [pageInput, setPageInput] = useState<string>(String(startPage));
  const [justFinishedBanner, setJustFinishedBanner] = useState<boolean>(false);

  const sessionCheckpointRef = useRef<number>(Date.now());

  const flipContainerRef = useRef<HTMLDivElement | null>(null);
  const pageFlipRef = useRef<PageFlip | null>(null);
  const pageNodesRef = useRef<HTMLElement[]>([]);
  const populatedRef = useRef<Set<number>>(new Set());
  const currentPageRef = useRef<number>(startPage);
  const prevTotalRef = useRef<number>(progress.totalPages || book.totalPages);
  const coverUrlRef = useRef<string | null>(coverUrl);
  coverUrlRef.current = coverUrl;
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const spotlightRafRef = useRef<number>(0);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  useEffect(() => {
    let timerId = 0;
    const onResize = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        setViewport({ w: window.innerWidth, h: window.innerHeight });
      }, 180);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      if (spotlightRafRef.current) {
        window.cancelAnimationFrame(spotlightRafRef.current);
      }
      // Flush accumulated reading seconds on reader close
      const deltaSec = Math.round(
        (Date.now() - sessionCheckpointRef.current) / 1000
      );
      if (deltaSec >= 3 && deltaSec < 14400) {
        onUpdateProgress((prev) => ({
          ...prev,
          readingSeconds: (prev.readingSeconds || 0) + deltaSec,
          lastReadAt: Date.now(),
        }));
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Compute crisp single-page dimensions for StPageFlip
  const pageDims = useMemo(() => {
    const availH = Math.max(460, Math.min(820, viewport.h - 126));
    if (isMobile) {
      const w = Math.max(300, Math.min(440, viewport.w - 24));
      return { width: Math.floor(w), height: Math.floor(availH) };
    }
    const maxSpreadW = Math.min(1240, viewport.w - 130);
    const singleW = Math.max(380, Math.floor(maxSpreadW / 2));
    return { width: singleW, height: Math.floor(availH) };
  }, [viewport, isMobile]);

  // Text column interior size (subtracting horizontal/vertical padding & header/footer)
  const textColWidth = pageDims.width - (isMobile ? 44 : 76);
  const textColHeight = pageDims.height - 92;

  useEffect(() => {
    const now = Date.now();
    const todayIso = new Date().toISOString().slice(0, 10);
    onUpdateProgress((prev) => {
      const dates = prev.readDates || [];
      const nextDates = dates.includes(todayIso) ? dates : [...dates, todayIso];
      return {
        ...prev,
        firstOpenedAt: prev.firstOpenedAt ?? now,
        lastReadAt: now,
        readDates: nextDates,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id]);

  // Pomodoro timer tick (only active while pomoRunning === true)
  useEffect(() => {
    if (!pomoRunning) return;
    const id = window.setInterval(() => {
      setPomoSecondsLeft((sec) => {
        if (sec <= 1) {
          setPomoRunning(false);
          setPomoFinishedToast(true);
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomoRunning]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    setBookText(null);
    setScannedPdfPages(0);

    if (book.textUrl) {
      loadBookTextData(book)
        .then((data) => {
          if (!active) return;
          if (data.paragraphs.length > 0) {
            setBookText(data);
            setLoading(false);
          } else {
            return loadPdfDocument(book).then((doc) => {
              if (!active) return;
              setScannedPdfPages(doc.numPages);
              setLoading(false);
            });
          }
        })
        .catch((err) => {
          if (!active) return;
          setErrorMsg(err?.message || 'Không thể tải nội dung cuốn sách này.');
          setLoading(false);
        });
    } else {
      // Scanned image PDF or custom uploaded PDF without pre-extracted JSON
      loadBookTextData(book)
        .then(async (data) => {
          if (!active) return;
          if (data.paragraphs.length > 10) {
            setBookText(data);
            setLoading(false);
          } else {
            const doc = await loadPdfDocument(book);
            if (!active) return;
            setScannedPdfPages(doc.numPages);
            setLoading(false);
          }
        })
        .catch(async () => {
          try {
            const doc = await loadPdfDocument(book);
            if (!active) return;
            setScannedPdfPages(doc.numPages);
            setLoading(false);
          } catch (err) {
            if (!active) return;
            setErrorMsg(
              err instanceof Error
                ? err.message
                : 'Không thể tải nội dung cuốn sách này.'
            );
            setLoading(false);
          }
        });
    }

    if (book.id !== 'truong-ca-achilles') {
      if (book.coverUrl) {
        setCoverUrl(book.coverUrl);
      } else if (book.pdfUrl) {
        getBookCoverUrl(book).then((url) => {
          if (active) setCoverUrl(url);
        });
      } else {
        setCoverUrl(null);
      }
    }

    return () => {
      active = false;
    };
  }, [book]);

  const activeFontOption =
    READER_FONT_OPTIONS.find((f) => f.id === fontFamily) ||
    READER_FONT_OPTIONS[0];

  // Lossless exact canvas word-wrap pagination matching StPageFlip's exact single-page size!
  const paginated = useMemo(() => {
    if (scannedPdfPages > 0) {
      return {
        pages: [] as PageBlock[][],
        totalPages: scannedPdfPages,
        toc: [{ title: 'Bìa sách', page: 1, level: 0 }],
        isScannedPdf: true,
      };
    }
    if (!bookText) return null;
    return {
      ...paginateBookText(bookText, {
        isMobile,
        fontSize,
        fontFamilyCss: activeFontOption.css,
        colWidth: textColWidth,
        colHeight: textColHeight,
      }),
      isScannedPdf: false,
    };
  }, [
    bookText,
    scannedPdfPages,
    isMobile,
    fontSize,
    activeFontOption.css,
    textColWidth,
    textColHeight,
  ]);

  const totalPages = paginated?.totalPages || progress.totalPages || book.totalPages;
  const toc = paginated?.toc || [{ title: 'Bìa sách', page: 1, level: 0 }];

  // Preserve reading ratio when fontSize or screen size changes
  useEffect(() => {
    if (!paginated) return;
    const oldTotal = prevTotalRef.current;
    const newTotal = paginated.totalPages;
    if (oldTotal > 1 && newTotal !== oldTotal) {
      const cur = currentPageRef.current;
      const next =
        cur <= 1
          ? 1
          : Math.max(
              2,
              Math.min(
                newTotal,
                Math.round(((cur - 1) / (oldTotal - 1)) * (newTotal - 1)) + 1
              )
            );
      setCurrentPage(next);
      currentPageRef.current = next;
    }
    prevTotalRef.current = newTotal;
    onUpdateProgress((prev) => ({ ...prev, totalPages: newTotal }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paginated?.totalPages]);

  const renderCoverNode = useCallback(
    (el: HTMLElement) => {
      const currentCover = coverUrlRef.current;
      if (book.id === 'truong-ca-achilles') {
        el.innerHTML = `<div class="stf-cover-wrap">${buildAchillesCoverSvgHtml()}</div>`;
      } else if (currentCover) {
        el.innerHTML = `<div class="stf-cover-wrap"><img src="${currentCover}" alt="${escapeHtml(book.title)}" decoding="async" style="width:100%;height:100%;object-fit:cover;object-position:top;" /></div>`;
      } else {
        el.innerHTML = `<div class="stf-cover-wrap stf-cover-fallback" style="background:${book.spineColor};color:${book.spineTextColor}">
          <div style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;opacity:0.75">${escapeHtml(book.genre)}</div>
          <div style="font-family:'Cormorant Garamond',serif;font-size:34px;font-weight:700;line-height:1.15">${escapeHtml(book.title)}</div>
          <div style="font-family:'Newsreader',serif;font-style:italic;opacity:0.85">${escapeHtml(book.author)}</div>
        </div>`;
      }
    },
    [book]
  );

  // Populate HTML for a tight window around centerIdx (0-based) and evict distant DOM nodes to keep long books fast
  const populateWindow = useCallback(
    (centerIdx: number) => {
      if (!paginated) return;
      const nodes = pageNodesRef.current;
      const keepStart = Math.max(0, centerIdx - 14);
      const keepEnd = Math.min(nodes.length - 1, centerIdx + 16);

      // Evict far-away pages (keep Page 0 cover always intact)
      for (const existingIdx of Array.from(populatedRef.current)) {
        if (existingIdx !== 0 && (existingIdx < keepStart || existingIdx > keepEnd)) {
          const farEl = nodes[existingIdx];
          if (farEl) farEl.innerHTML = '';
          populatedRef.current.delete(existingIdx);
        }
      }

      const start = Math.max(0, centerIdx - 6);
      const end = Math.min(nodes.length - 1, centerIdx + 8);

      const populateSingleIdx = (idx: number) => {
        if (populatedRef.current.has(idx)) return;
        const el = nodes[idx];
        if (!el) return;
        populatedRef.current.add(idx);

        const pageNum = idx + 1;

        if (paginated.isScannedPdf) {
          el.innerHTML = `<div class="stf-page-inner" style="align-items:center;justify-content:center;padding:8px;"><div style="font-size:12px;opacity:0.6;">Đang tải trang ${pageNum}...</div></div>`;
          loadPdfDocument(book)
            .then((doc) => renderPageToDataUrl(doc, pageNum, pageDims.width))
            .then((imgUrl) => {
              if (populatedRef.current.has(idx)) {
                el.innerHTML = `<div class="stf-cover-wrap" style="background:#fff;display:flex;align-items:center;justify-content:center;"><img src="${imgUrl}" alt="Trang ${pageNum}" decoding="async" style="max-width:100%;max-height:100%;object-fit:contain;" /></div>`;
              }
            })
            .catch(() => {});
          return;
        }

        if (pageNum === 1) {
          renderCoverNode(el);
          return;
        }

        const blocks: PageBlock[] = paginated.pages[idx - 1] || [];
        const isLeft = idx % 2 === 1;
        const runningHeader = isLeft
          ? escapeHtml(book.title)
          : escapeHtml(book.author);

        const bodyHtml = blocks
          .map((b) => {
            if (b.isHeading) {
              return `<h3 class="stf-heading" style="font-size:${Math.round(fontSize * 1.42)}px">${escapeHtml(b.text)}</h3>`;
            }
            if (b.isMeta) {
              return `<p class="stf-meta">${escapeHtml(b.text)}</p>`;
            }
            return `<p class="stf-para ${b.continued ? 'stf-continued' : ''}">${escapeHtml(b.text)}</p>`;
          })
          .join('');

        el.innerHTML = `
          <div class="stf-page-inner ${isMobile ? 'stf-mobile-pad' : 'stf-desktop-pad'}">
            <div class="stf-running-header">${runningHeader}</div>
            <div class="stf-body" style="font-size:${fontSize}px">${bodyHtml}</div>
            <div class="stf-page-num">${pageNum}</div>
          </div>
        `;
      };

      if (nodes.length > 0 && !populatedRef.current.has(0)) {
        populateSingleIdx(0);
      }
      for (let idx = start; idx <= end; idx++) {
        populateSingleIdx(idx);
      }
    },
    [paginated, book, fontSize, isMobile, pageDims.width, renderCoverNode]
  );

  // Mount / Re-mount StPageFlip cleanly when book, fontSize, or page dimensions change
  useEffect(() => {
    const container = flipContainerRef.current;
    if (!container || !paginated) return;

    // Clean up previous instance
    if (pageFlipRef.current) {
      try {
        pageFlipRef.current.destroy();
      } catch {
        // ignore
      }
      pageFlipRef.current = null;
    }

    container.innerHTML = '';
    populatedRef.current.clear();

    const bookEl = document.createElement('div');
    bookEl.className = 'stf-book-root';
    container.appendChild(bookEl);

    const nodes: HTMLElement[] = [];
    for (let i = 0; i < paginated.totalPages; i++) {
      const pageDiv = document.createElement('div');
      pageDiv.className = i === 0 ? 'stf-page stf-hard-cover' : 'stf-page';
      if (i === 0) pageDiv.setAttribute('data-density', 'hard');
      bookEl.appendChild(pageDiv);
      nodes.push(pageDiv);
    }
    pageNodesRef.current = nodes;

    const initialIdx = Math.max(
      0,
      Math.min(paginated.totalPages - 1, currentPageRef.current - 1)
    );
    populateWindow(initialIdx);

    const pf = new PageFlip(bookEl, {
      width: pageDims.width,
      height: pageDims.height,
      size: 'fixed',
      drawShadow: true,
      maxShadowOpacity: 0.44,
      flippingTime: 820,
      usePortrait: isMobile,
      showCover: true,
      showPageCorners: true,
      useMouseEvents: true,
      swipeDistance: 25,
      clickEventForward: false,
      mobileScrollSupport: false,
      startPage: initialIdx,
    });

    pf.loadFromHTML(nodes);
    pf.on('flip', (e) => {
      const newIdx = Number(e.data) || 0;
      populateWindow(newIdx);
      setCurrentPage(newIdx + 1);
    });

    pageFlipRef.current = pf;

    return () => {
      try {
        pf.destroy();
      } catch {
        // ignore
      }
      pageFlipRef.current = null;
    };
  }, [paginated, pageDims.width, pageDims.height, isMobile, populateWindow]);

  // If coverUrl loads after initial mount, refresh ONLY page 0 without destroying PageFlip or evicting active pages
  useEffect(() => {
    if (!coverUrl || book.id === 'truong-ca-achilles' || paginated?.isScannedPdf) {
      return;
    }
    const coverEl = pageNodesRef.current[0];
    if (coverEl) {
      renderCoverNode(coverEl);
      populatedRef.current.add(0);
    }
  }, [coverUrl, book.id, paginated?.isScannedPdf, renderCoverNode]);

  // Debounced progress persistence
  useEffect(() => {
    setPageInput(String(currentPage));
    const timer = window.setTimeout(() => {
      const now = Date.now();
      const deltaSec = Math.round((now - sessionCheckpointRef.current) / 1000);
      const validDelta = deltaSec >= 2 && deltaSec < 1800 ? deltaSec : 0;
      if (validDelta > 0) {
        sessionCheckpointRef.current = now;
      }
      const reachedEnd = totalPages > 1 && currentPage >= totalPages;
      onUpdateProgress((prev) => {
        const nextFinished = prev.isFinished || reachedEnd;
        const nextFinishedAt = prev.finishedAt ?? (reachedEnd ? now : null);
        if (reachedEnd && !prev.isFinished) {
          setJustFinishedBanner(true);
        }
        return {
          ...prev,
          currentPage,
          firstOpenedAt: prev.firstOpenedAt ?? now,
          lastReadAt: now,
          readingSeconds: (prev.readingSeconds || 0) + validDelta,
          isFinished: nextFinished,
          finishedAt: nextFinishedAt,
        };
      });
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, totalPages]);

  const goNext = useCallback(() => {
    const pf = pageFlipRef.current;
    if (!pf) return;
    populateWindow(currentPageRef.current + 1);
    pf.flipNext('bottom');
  }, [populateWindow]);

  const goPrev = useCallback(() => {
    const pf = pageFlipRef.current;
    if (!pf) return;
    populateWindow(Math.max(0, currentPageRef.current - 3));
    pf.flipPrev('bottom');
  }, [populateWindow]);

  const jumpToPage = useCallback(
    (targetPage: number) => {
      const clamped = Math.max(1, Math.min(totalPages, targetPage));
      populateWindow(clamped - 1);
      setCurrentPage(clamped);
      pageFlipRef.current?.turnToPage(clamped - 1);
    },
    [totalPages, populateWindow]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        if (!paginated?.isScannedPdf) {
          e.preventDefault();
          setShowSearchPanel(true);
          setShowToc(false);
          setShowBookmarkPanel(false);
          setShowQuotePanel(false);
        }
        return;
      }
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Escape') {
        if (
          selectionPopover ||
          showSearchPanel ||
          showQuotePanel ||
          showToc ||
          showBookmarkPanel ||
          showStudyPanel
        ) {
          setSelectionPopover(null);
          setShowSearchPanel(false);
          setShowQuotePanel(false);
          setShowToc(false);
          setShowBookmarkPanel(false);
          setShowStudyPanel(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    goNext,
    goPrev,
    onClose,
    paginated?.isScannedPdf,
    selectionPopover,
    showSearchPanel,
    showQuotePanel,
    showToc,
    showBookmarkPanel,
    showStudyPanel,
  ]);

  const inBookMatches = useMemo(() => {
    const rawQ = inBookQuery.trim();
    if (!rawQ || rawQ.length < 2 || !paginated || paginated.isScannedPdf) {
      return [] as Array<{ page: number; snippet: string }>;
    }
    const norm = (s: string) =>
      s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/gi, 'd')
        .toLowerCase();
    const qNorm = norm(rawQ);
    const hits: Array<{ page: number; snippet: string }> = [];

    for (let i = 0; i < paginated.pages.length && hits.length < 60; i++) {
      const pageText = paginated.pages[i].map((b) => b.text).join(' ');
      const idx = norm(pageText).indexOf(qNorm);
      if (idx !== -1) {
        const start = Math.max(0, idx - 42);
        const end = Math.min(pageText.length, idx + rawQ.length + 72);
        const prefix = start > 0 ? '…' : '';
        const suffix = end < pageText.length ? '…' : '';
        hits.push({
          page: i + 2,
          snippet: `${prefix}${pageText.slice(start, end).trim()}${suffix}`,
        });
      }
    }
    return hits;
  }, [inBookQuery, paginated]);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleSaveQuote = () => {
    const cleaned = quoteText.trim();
    if (!cleaned) return;
    onUpdateProgress((prev) => ({
      ...prev,
      quotes: [
        {
          id: `qt-${Date.now()}`,
          page: currentPage,
          text: cleaned,
          note: quoteNote.trim() || undefined,
          createdAt: Date.now(),
        },
        ...(prev.quotes || []),
      ],
    }));
    setQuoteText('');
    setQuoteNote('');
  };

  const handleDeleteQuote = (quoteId: string) => {
    onUpdateProgress((prev) => ({
      ...prev,
      quotes: (prev.quotes || []).filter((q) => q.id !== quoteId),
    }));
  };

  const handleGrabCurrentPageExcerpt = () => {
    if (!paginated || paginated.isScannedPdf || currentPage < 2) return;
    const blocks = paginated.pages[currentPage - 2] || [];
    const firstPara = blocks.find((b) => !b.isHeading && !b.isMeta)?.text || '';
    if (firstPara) {
      setQuoteText(firstPara.slice(0, 220));
    }
  };

  const handleStageMouseUp = () => {
    if (!selectMode) return;
    const sel = window.getSelection();
    const text = sel ? sel.toString().replace(/\s+/g, ' ').trim() : '';
    if (text.length < 2 || !sel || sel.rangeCount === 0) {
      setSelectionPopover(null);
      return;
    }
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;
    setSelectionPopover({
      text: text.slice(0, 420),
      x: Math.max(150, Math.min(window.innerWidth - 150, rect.left + rect.width / 2)),
      y: Math.max(70, rect.top - 12),
    });
  };

  const handleQuickSaveQuoteFromSelection = () => {
    if (!selectionPopover) return;
    const text = selectionPopover.text;
    onUpdateProgress((prev) => ({
      ...prev,
      quotes: [
        {
          id: `qt-${Date.now()}`,
          page: currentPage,
          text,
          createdAt: Date.now(),
        },
        ...(prev.quotes || []),
      ],
    }));
    window.getSelection()?.removeAllRanges();
    setSelectionPopover(null);
    setShowQuotePanel(true);
    setShowStudyPanel(false);
    setShowToc(false);
    setShowBookmarkPanel(false);
    setShowSearchPanel(false);
  };

  const handleQuickCreateFlashcardFromSelection = () => {
    if (!selectionPopover) return;
    setDraftFlashcardFront(selectionPopover.text);
    setStudyInitialTab('flashcards');
    window.getSelection()?.removeAllRanges();
    setSelectionPopover(null);
    setShowStudyPanel(true);
    setShowQuotePanel(false);
    setShowToc(false);
    setShowBookmarkPanel(false);
    setShowSearchPanel(false);
  };

  const handleCopySelection = () => {
    if (!selectionPopover) return;
    navigator.clipboard?.writeText(selectionPopover.text).catch(() => {});
    setCopiedToast(true);
    window.setTimeout(() => setCopiedToast(false), 1400);
    window.getSelection()?.removeAllRanges();
    setSelectionPopover(null);
  };

  const handleLookupSelection = () => {
    if (!selectionPopover) return;
    const q = encodeURIComponent(selectionPopover.text.slice(0, 80));
    window.open(
      `https://vi.wikipedia.org/w/index.php?search=${q}`,
      '_blank',
      'noopener,noreferrer'
    );
    window.getSelection()?.removeAllRanges();
    setSelectionPopover(null);
  };

  const theme = THEME_VARS[paperTheme];
  const activeChapter = useMemo(() => {
    for (let i = toc.length - 1; i >= 0; i--) {
      if (toc[i].page <= currentPage) return toc[i];
    }
    return undefined;
  }, [toc, currentPage]);

  const activeBookmark =
    progress.bookmarks.find(
      (b) => Math.abs(b.page - currentPage) <= (isMobile ? 0 : 1)
    ) ||
    (progress.bookmarkedPage &&
    Math.abs(progress.bookmarkedPage - currentPage) <= (isMobile ? 0 : 1)
      ? {
          id: 'primary',
          page: progress.bookmarkedPage,
          style: progress.bookmarkStyle,
          createdAt: Date.now(),
        }
      : null);

  const handleSaveBookmark = () => {
    const targetPage = currentPage;
    onUpdateProgress((prev) => {
      const filtered = prev.bookmarks.filter((b) => b.page !== targetPage);
      return {
        ...prev,
        bookmarkedPage: targetPage,
        bookmarkStyle: selectedStyle,
        bookmarks: [
          {
            id: `bm-${Date.now()}`,
            page: targetPage,
            style: selectedStyle,
            note: bookmarkNote.trim() || undefined,
            createdAt: Date.now(),
          },
          ...filtered,
        ],
      };
    });
    setBookmarkNote('');
    setShowBookmarkPanel(false);
  };

  const handleRemoveBookmark = (page: number) => {
    onUpdateProgress((prev) => {
      const remaining = prev.bookmarks.filter((b) => b.page !== page);
      const nextPrimary =
        prev.bookmarkedPage === page
          ? remaining[0]?.page ?? null
          : prev.bookmarkedPage;
      return {
        ...prev,
        bookmarkedPage: nextPrimary,
        bookmarks: remaining,
      };
    });
  };

  const handleToggleFinished = () => {
    const now = Date.now();
    onUpdateProgress((prev) => {
      if (prev.isFinished) {
        return { ...prev, isFinished: false, finishedAt: null };
      }
      setJustFinishedBanner(true);
      return {
        ...prev,
        isFinished: true,
        firstOpenedAt: prev.firstOpenedAt ?? now,
        finishedAt: now,
        lastReadAt: now,
      };
    });
  };

  const handleJumpForm = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(pageInput, 10);
    if (!Number.isNaN(parsed)) {
      jumpToPage(parsed);
    }
  };

  const progressPercent = Math.round(
    (currentPage / Math.max(1, totalPages)) * 100
  );

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col ${theme.backdrop} text-[#F7F1E5] select-none`}
      style={
        {
          '--reader-bg': theme.pageBg,
          '--reader-body': theme.bodyColor,
          '--reader-muted': theme.mutedColor,
          '--reader-heading': theme.headingColor,
          '--reader-font': activeFontOption.css,
        } as React.CSSProperties
      }
    >
      {/* Top Reader Toolbar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/30 px-3 sm:px-6 py-1.5 backdrop-blur-md">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-[#F5EAD6] transition hover:bg-white/15"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Về tủ sách</span>
          </button>

          <div className="min-w-0">
            <h1 className="truncate font-display text-lg sm:text-xl font-semibold leading-tight text-[#FBF6EC]">
              {book.title}
            </h1>
            <p className="truncate text-[11px] text-[#CBB89E]">
              {activeChapter ? activeChapter.title : book.author}
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Font Family Selector Dropdown */}
          {!paginated?.isScannedPdf && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowFontMenu((s) => !s)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  showFontMenu
                    ? 'border-[#E5C16C] bg-[#C28E48] text-[#1E140D]'
                    : 'border-white/15 bg-white/5 text-[#F5EAD6] hover:bg-white/15'
                }`}
                title={`Đổi font chữ đọc sách (Đang dùng: ${activeFontOption.label})`}
              >
                <span
                  className="text-sm font-bold leading-none"
                  style={{ fontFamily: activeFontOption.css }}
                >
                  Aa
                </span>
                <span className="hidden xl:inline max-w-[82px] truncate">
                  {activeFontOption.label}
                </span>
              </button>

              {showFontMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowFontMenu(false)}
                  />
                  <div className="absolute right-0 top-full z-50 mt-2 w-60 rounded-xl border border-[#C9B393]/40 bg-[#FAF5EC] p-1.5 text-[#221A14] shadow-2xl">
                    <p className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#7A6451]">
                      Chọn font chữ đọc sách
                    </p>
                    <div className="space-y-1">
                      {READER_FONT_OPTIONS.map((opt) => {
                        const isSelected = opt.id === activeFontOption.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              onChangeFontFamily(opt.id);
                              setShowFontMenu(false);
                            }}
                            className={`flex w-full flex-col rounded-lg px-2.5 py-1.5 text-left transition ${
                              isSelected
                                ? 'bg-[#3A2317] text-[#F8E7C2]'
                                : 'hover:bg-[#EFE4D1] text-[#241B14]'
                            }`}
                          >
                            <span
                              className="text-sm font-semibold leading-snug"
                              style={{ fontFamily: opt.css }}
                            >
                              {opt.label}
                            </span>
                            <span
                              className={`text-[10.5px] ${
                                isSelected ? 'text-[#DFC9A6]' : 'text-[#7A6451]'
                              }`}
                            >
                              {opt.desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          <div className="inline-flex items-center rounded-lg border border-white/15 bg-white/5 p-0.5">
            <button
              type="button"
              onClick={() => onChangeFontSize(Math.max(13, fontSize - 1))}
              disabled={fontSize <= 13}
              className="flex h-7 w-7 items-center justify-center rounded-md text-[#F5EAD6] transition hover:bg-white/15 disabled:opacity-35"
              aria-label="Giảm cỡ chữ"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="px-1.5 font-mono text-[11px] text-[#F2D694]">
              {fontSize}px
            </span>
            <button
              type="button"
              onClick={() => onChangeFontSize(Math.min(24, fontSize + 1))}
              disabled={fontSize >= 24}
              className="flex h-7 w-7 items-center justify-center rounded-md text-[#F5EAD6] transition hover:bg-white/15 disabled:opacity-35"
              aria-label="Tăng cỡ chữ"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowToc((s) => !s);
              setShowBookmarkPanel(false);
              setShowSearchPanel(false);
              setShowQuotePanel(false);
              setShowStudyPanel(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              showToc
                ? 'bg-[#C28E48] text-[#1E140D]'
                : 'border border-white/15 bg-white/5 text-[#F5EAD6] hover:bg-white/15'
            }`}
          >
            <List className="h-4 w-4" />
            <span className="hidden sm:inline">Mục lục</span>
          </button>

          {!paginated?.isScannedPdf && (
            <button
              type="button"
              onClick={() => {
                setSelectMode((s) => !s);
                setSelectionPopover(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                selectMode
                  ? 'bg-[#D49B35] text-[#1D130B] shadow'
                  : 'border border-white/15 bg-white/5 text-[#F5EAD6] hover:bg-white/15'
              }`}
              title={
                selectMode
                  ? 'Đang bật chế độ Chọn chữ: bôi đen câu văn trên trang để lưu trích dẫn / tạo flashcard / tra từ (lật trang bằng mũi tên)'
                  : 'Bật chế độ Chọn chữ để bôi đen câu văn trên trang sách'
              }
            >
              <Highlighter className="h-4 w-4" />
              <span className="hidden lg:inline">
                {selectMode ? 'Đang chọn chữ' : 'Chọn chữ'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setShowStudyPanel((s) => !s);
              setShowToc(false);
              setShowBookmarkPanel(false);
              setShowSearchPanel(false);
              setShowQuotePanel(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              showStudyPanel || pomoRunning
                ? 'bg-[#2C5B52] text-[#E9FAF4] shadow'
                : 'border border-white/15 bg-white/5 text-[#F5EAD6] hover:bg-white/15'
            }`}
            title="Góc Học Sách: Flashcard, Tóm tắt chương & Pomodoro"
          >
            {pomoRunning ? (
              <Timer className="h-4 w-4 text-[#F3D37A]" />
            ) : (
              <GraduationCap className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {pomoRunning ? formatMmSs(pomoSecondsLeft) : 'Học sách'}
            </span>
          </button>

          {!paginated?.isScannedPdf && (
            <button
              type="button"
              onClick={() => {
                setShowSearchPanel((s) => !s);
                setShowToc(false);
                setShowBookmarkPanel(false);
                setShowQuotePanel(false);
                setShowStudyPanel(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                showSearchPanel
                  ? 'bg-[#C28E48] text-[#1E140D]'
                  : 'border border-white/15 bg-white/5 text-[#F5EAD6] hover:bg-white/15'
              }`}
              title="Tìm kiếm trong sách (Ctrl+F)"
            >
              <Search className="h-4 w-4" />
              <span className="hidden xl:inline">Tìm chữ</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setShowQuotePanel((s) => !s);
              setShowToc(false);
              setShowBookmarkPanel(false);
              setShowSearchPanel(false);
              setShowStudyPanel(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              showQuotePanel
                ? 'bg-[#9E5B24] text-white'
                : 'border border-white/15 bg-white/5 text-[#F5EAD6] hover:bg-white/15'
            }`}
            title="Lưu trích dẫn hay & ghi chú"
          >
            <Quote className="h-4 w-4" />
            <span className="hidden xl:inline">Trích dẫn</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowBookmarkPanel((s) => !s);
              setShowToc(false);
              setShowSearchPanel(false);
              setShowQuotePanel(false);
              setShowStudyPanel(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              showBookmarkPanel || activeBookmark
                ? 'bg-[#8E2C5A] text-white shadow'
                : 'border border-white/15 bg-white/5 text-[#F5EAD6] hover:bg-white/15'
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${activeBookmark ? 'fill-current' : ''}`}
            />
            <span className="hidden sm:inline">
              {activeBookmark ? 'Đã đánh dấu' : 'Đánh dấu'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const order: PaperTheme[] = ['cream', 'white', 'sepia', 'night'];
              const next = order[(order.indexOf(paperTheme) + 1) % order.length];
              onChangePaperTheme(next);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-[#F5EAD6] transition hover:bg-white/15"
            title={`Ánh sáng giấy: ${theme.label}`}
          >
            {paperTheme === 'night' ? (
              <Moon className="h-4 w-4 text-[#E7C27D]" />
            ) : (
              <Sun className="h-4 w-4 text-[#E7C27D]" />
            )}
            <span className="hidden md:inline">{theme.label}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="hidden sm:inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 p-1.5 text-[#F5EAD6] transition hover:bg-white/15"
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Đọc toàn màn hình'}
            aria-label="Toàn màn hình"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleFinished}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              progress.isFinished
                ? 'bg-[#256D4F] text-white'
                : 'border border-white/15 bg-white/5 text-[#F5EAD6] hover:bg-white/15'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span className="hidden md:inline">
              {progress.isFinished ? 'Đã đọc xong' : 'Hoàn thành'}
            </span>
          </button>
        </div>
      </header>

      {pomoFinishedToast && (
        <div className="flex items-center justify-between bg-[#244E46] px-5 py-1.5 text-xs text-[#E8FAF5]">
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-[#F3D37A]" />
            <span>
              Hoàn thành phiên đọc sâu{' '}
              <strong>{pomoPresetMinutes} phút</strong>! Hãy nghỉ mắt một chút
              hoặc ghi vài dòng tóm tắt chương nhé ✨
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPomoFinishedToast(false)}
            className="rounded p-1 hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {copiedToast && (
        <div className="fixed bottom-16 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#24664B] px-4 py-1.5 text-xs font-semibold text-white shadow-lg">
          Đã sao chép đoạn văn ✓
        </div>
      )}

      {/* Floating Inline Text-Selection Study Popover */}
      {selectionPopover && (
        <div
          className="fixed z-50 flex -translate-x-1/2 -translate-y-full items-center gap-1 rounded-full border border-[#E5C16C]/50 bg-[#1E140E]/95 px-2 py-1 text-[11px] text-[#F8E7C2] shadow-2xl backdrop-blur-md"
          style={{ left: selectionPopover.x, top: selectionPopover.y }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={handleQuickSaveQuoteFromSelection}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition hover:bg-[#9E5B24] hover:text-white"
          >
            <Quote className="h-3 w-3" />
            Trích dẫn
          </button>
          <button
            type="button"
            onClick={handleQuickCreateFlashcardFromSelection}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition hover:bg-[#2C5B52] hover:text-white"
          >
            <Layers className="h-3 w-3" />
            Flashcard
          </button>
          <button
            type="button"
            onClick={handleLookupSelection}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition hover:bg-white/15"
          >
            <ExternalLink className="h-3 w-3" />
            Tra từ
          </button>
          <button
            type="button"
            onClick={handleCopySelection}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 font-medium transition hover:bg-white/15"
            title="Sao chép"
          >
            <Copy className="h-3 w-3" />
          </button>
        </div>
      )}

      {justFinishedBanner && (
        <div className="flex items-center justify-between bg-[#1F4E3D] px-5 py-1.5 text-xs text-[#E7F8EE]">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#F3D37A]" />
            <span>
              Chúc mừng! Bạn đã hoàn thành <strong>{book.title}</strong> trong{' '}
              <strong>
                {formatReadingDuration(
                  progress.firstOpenedAt,
                  progress.finishedAt || Date.now()
                )}
              </strong>
              .
            </span>
          </div>
          <button
            type="button"
            onClick={() => setJustFinishedBanner(false)}
            className="rounded p-1 hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Soft-Paper StPageFlip Reading Stage */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-2 py-2 sm:px-4">
        {/* TOC Drawer */}
        {showToc && (
          <aside className="absolute inset-y-0 left-0 z-40 flex w-72 sm:w-80 flex-col border-r border-[#C9B393]/30 bg-[#FAF5EC] text-[#221A14] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E3D5BF] px-5 py-3.5">
              <div>
                <h2 className="font-display text-xl font-bold">Mục lục</h2>
                <p className="text-[11px] text-[#7A6451]">
                  {toc.length} phần · {totalPages} trang
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowToc(false)}
                className="rounded-lg p-1.5 text-[#6B5B4E] hover:bg-[#EAE0CE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {toc.map((item, idx) => {
                const isCurrent = activeChapter?.page === item.page;
                return (
                  <button
                    key={`${item.page}-${idx}`}
                    type="button"
                    onClick={() => {
                      jumpToPage(item.page);
                      setShowToc(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition ${
                      isCurrent
                        ? 'bg-[#3A2317] font-semibold text-[#F7F1E5]'
                        : 'text-[#3A2B20] hover:bg-[#EDE2D0]'
                    }`}
                  >
                    <span className="truncate pr-2">{item.title}</span>
                    <span
                      className={`shrink-0 font-mono text-[11px] ${
                        isCurrent ? 'text-[#E5B968]' : 'text-[#8C7762]'
                      }`}
                    >
                      tr. {item.page}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        {/* In-Book Search Drawer */}
        {showSearchPanel && (
          <aside className="absolute inset-y-0 left-0 z-40 flex w-80 sm:w-96 flex-col border-r border-[#C9B393]/30 bg-[#FAF5EC] text-[#221A14] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E3D5BF] px-4 py-3">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-[#7A4B2A]" />
                <h2 className="font-display text-xl font-bold">
                  Tìm kiếm trong sách
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSearchPanel(false)}
                className="rounded-lg p-1.5 text-[#6B5B4E] hover:bg-[#EAE0CE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="border-b border-[#E3D5BF] p-3">
              <input
                type="text"
                autoFocus
                value={inBookQuery}
                onChange={(e) => setInBookQuery(e.target.value)}
                placeholder="Nhập từ khóa hoặc tên nhân vật (từ 2 ký tự)..."
                className="w-full rounded-lg border border-[#D8C7AE] bg-white px-3 py-2 text-xs text-[#221A14] placeholder:text-[#A5937F] focus:border-[#7A4B2A] focus:outline-none"
              />
              {inBookQuery.trim().length >= 2 && (
                <p className="mt-1.5 text-[11px] text-[#7A6451]">
                  Tìm thấy <strong>{inBookMatches.length}</strong> trang khớp
                  {inBookMatches.length === 60 ? ' (hiển thị 60 kết quả đầu)' : ''}
                </p>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {inBookQuery.trim().length < 2 ? (
                <p className="py-8 text-center text-xs text-[#8A755F]">
                  Nhập từ khóa bất kỳ (không cần gõ dấu) để nhảy nhanh tới đoạn
                  văn trong cuốn sách này.
                </p>
              ) : inBookMatches.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#8A755F]">
                  Không tìm thấy đoạn văn nào khớp với “{inBookQuery}”.
                </p>
              ) : (
                inBookMatches.map((m, i) => (
                  <button
                    key={`${m.page}-${i}`}
                    type="button"
                    onClick={() => {
                      jumpToPage(m.page);
                      setShowSearchPanel(false);
                    }}
                    className="block w-full rounded-xl border border-[#E4D6C1] bg-white p-2.5 text-left transition hover:border-[#BFA47E] hover:bg-[#F8F1E5]"
                  >
                    <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[#7A4B2A]">
                      <span>Trang {m.page}</span>
                      <span className="text-[10px] font-normal text-[#9A856F]">
                        Nhấn để mở →
                      </span>
                    </div>
                    <p className="line-clamp-3 font-serif text-xs leading-relaxed text-[#3A2B20]">
                      {m.snippet}
                    </p>
                  </button>
                ))
              )}
            </div>
          </aside>
        )}

        {/* Quote & Reading Notes Drawer */}
        {showQuotePanel && (
          <aside className="absolute inset-y-0 right-0 z-40 flex w-80 sm:w-[390px] flex-col border-l border-[#C9B393]/30 bg-[#FAF5EC] text-[#221A14] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E3D5BF] px-5 py-3.5">
              <div>
                <h2 className="font-display text-xl font-bold">
                  Trích dẫn hay ✨
                </h2>
                <p className="text-[11px] text-[#7A6451]">
                  Lưu câu văn tâm đắc tại trang {currentPage}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuotePanel(false)}
                className="rounded-lg p-1.5 text-[#6B5B4E] hover:bg-[#EAE0CE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {!paginated?.isScannedPdf && currentPage >= 2 && (
                <button
                  type="button"
                  onClick={handleGrabCurrentPageExcerpt}
                  className="w-full rounded-lg border border-dashed border-[#C7AD87] bg-[#F3E9D8] px-3 py-1.5 text-[11px] font-medium text-[#5A3E2A] hover:bg-[#EBDDCA]"
                >
                  + Lấy nhanh đoạn mở đầu trang {currentPage}
                </button>
              )}
              <textarea
                rows={3}
                value={quoteText}
                onChange={(e) => setQuoteText(e.target.value)}
                placeholder="Gõ hoặc dán câu trích dẫn hay bạn muốn lưu lại..."
                className="w-full rounded-lg border border-[#D8C7AE] bg-white px-3 py-2 font-serif text-xs text-[#221A14] placeholder:text-[#A5937F] focus:border-[#9E5B24] focus:outline-none"
              />
              <input
                type="text"
                value={quoteNote}
                onChange={(e) => setQuoteNote(e.target.value)}
                placeholder="Cảm nghĩ ngắn (tuỳ chọn)..."
                className="w-full rounded-lg border border-[#D8C7AE] bg-white px-3 py-2 text-xs text-[#221A14] placeholder:text-[#A5937F] focus:border-[#9E5B24] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveQuote}
                disabled={!quoteText.trim()}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#9E5B24] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#7F4619] disabled:opacity-45"
              >
                <Quote className="h-3.5 w-3.5" />
                Lưu trích dẫn trang {currentPage}
              </button>

              <div className="border-t border-[#E3D5BF] pt-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#7A6451]">
                  Đã lưu trong cuốn này ({(progress.quotes || []).length})
                </p>
                {(progress.quotes || []).length === 0 ? (
                  <p className="rounded-lg bg-[#F2E9DA] p-3 text-xs italic text-[#7A6451]">
                    Chưa có trích dẫn nào cho cuốn sách này.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {(progress.quotes || []).map((q) => (
                      <div
                        key={q.id}
                        className="rounded-xl border border-[#E2D4BF] bg-white p-2.5"
                      >
                        <p className="font-serif text-xs italic leading-relaxed text-[#241B14]">
                          “{q.text}”
                        </p>
                        {q.note && (
                          <p className="mt-1 text-[11px] text-[#6B5B4E]">
                            {q.note}
                          </p>
                        )}
                        <div className="mt-2 flex items-center justify-between text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              jumpToPage(q.page);
                              setShowQuotePanel(false);
                            }}
                            className="font-medium text-[#7A4B2A] hover:underline"
                          >
                            Mở trang {q.page}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuote(q.id)}
                            className="rounded p-1 text-[#9B8570] hover:bg-[#F5E6E6] hover:text-[#8E2C2C]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}

        {/* Study Studio Drawer (Flashcards, Chapter Summaries, Pomodoro) */}
        {showStudyPanel && (
          <StudyDrawer
            book={book}
            progress={progress}
            currentPage={currentPage}
            activeChapterTitle={activeChapter?.title || ''}
            initialTab={studyInitialTab}
            draftFlashcardFront={draftFlashcardFront}
            onClearDraftFlashcard={() => setDraftFlashcardFront('')}
            onJumpToPage={jumpToPage}
            onUpdateProgress={onUpdateProgress}
            pomoSecondsLeft={pomoSecondsLeft}
            pomoRunning={pomoRunning}
            pomoPresetMinutes={pomoPresetMinutes}
            onSelectPomoPreset={(mins) => {
              setPomoRunning(false);
              setPomoPresetMinutes(mins);
              setPomoSecondsLeft(mins * 60);
              setPomoFinishedToast(false);
            }}
            onTogglePomoRunning={() => {
              setPomoFinishedToast(false);
              if (pomoSecondsLeft <= 0) {
                setPomoSecondsLeft(pomoPresetMinutes * 60);
              }
              setPomoRunning((r) => !r);
            }}
            onResetPomo={() => {
              setPomoRunning(false);
              setPomoSecondsLeft(pomoPresetMinutes * 60);
              setPomoFinishedToast(false);
            }}
            onClose={() => setShowStudyPanel(false)}
          />
        )}

        {/* Bookmark Studio Drawer */}
        {showBookmarkPanel && (
          <aside className="absolute inset-y-0 right-0 z-40 flex w-80 sm:w-[400px] flex-col border-l border-[#C9B393]/30 bg-[#FAF5EC] text-[#221A14] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E3D5BF] px-5 py-3.5">
              <div>
                <h2 className="font-display text-xl font-bold">
                  Bộ sưu tập Bookmark ✨
                </h2>
                <p className="text-[11px] text-[#7A6451]">
                  Kẹp tại chính giữa gáy sách trang {currentPage}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBookmarkPanel(false)}
                className="rounded-lg p-1.5 text-[#6B5B4E] hover:bg-[#EAE0CE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                {BOOKMARK_STYLES.map((opt) => {
                  const active = selectedStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedStyle(opt.id)}
                      className={`flex items-center gap-2 rounded-xl border p-2 text-left transition ${
                        active
                          ? 'border-[#8E2C5A] bg-[#F6E8F0] ring-2 ring-[#8E2C5A]/25'
                          : 'border-[#E0D2BC] bg-white hover:border-[#C2A47E]'
                      }`}
                    >
                      <div className="flex h-14 w-9 shrink-0 items-center justify-center">
                        <DecorativeBookmark styleId={opt.id} size="sm" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-semibold text-[#221A14]">
                          {opt.name}
                        </p>
                        <p className="line-clamp-2 text-[9.5px] leading-snug text-[#7A6451]">
                          {opt.tagline}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                value={bookmarkNote}
                onChange={(e) => setBookmarkNote(e.target.value)}
                placeholder="Ghi chú ngắn (tuỳ chọn)..."
                className="w-full rounded-lg border border-[#D8C7AE] bg-white px-3 py-2 text-xs text-[#221A14] placeholder:text-[#A5937F] focus:border-[#8E2C5A] focus:outline-none"
              />

              <button
                type="button"
                onClick={handleSaveBookmark}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#8E2C5A] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#722047]"
              >
                <Sparkles className="h-4 w-4" />
                Kẹp bookmark tại trang {currentPage}
              </button>

              <div className="border-t border-[#E3D5BF] pt-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#7A6451]">
                  Các trang đã đánh dấu ({progress.bookmarks.length})
                </p>
                {progress.bookmarks.length === 0 ? (
                  <p className="rounded-lg bg-[#F2E9DA] p-3 text-xs italic text-[#7A6451]">
                    Chưa có trang nào được đánh dấu.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {progress.bookmarks.map((bm) => (
                      <div
                        key={bm.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#E2D4BF] bg-white p-2"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            jumpToPage(bm.page);
                            setShowBookmarkPanel(false);
                          }}
                          className="flex flex-1 items-center gap-2 text-left min-w-0"
                        >
                          <DecorativeBookmark styleId={bm.style} size="sm" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#221A14]">
                              Trang {bm.page}
                            </p>
                            {bm.note && (
                              <p className="truncate text-[11px] text-[#6B5B4E]">
                                “{bm.note}”
                              </p>
                            )}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveBookmark(bm.page)}
                          className="rounded-lg p-1.5 text-[#9B8570] hover:bg-[#F5E6E6] hover:text-[#8E2C2C]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}

        {/* Left Arrow */}
        <button
          type="button"
          onClick={goPrev}
          disabled={currentPage <= 1}
          className="hidden sm:flex mr-3 h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/30 text-[#F5EAD6] transition hover:bg-black/55 disabled:opacity-20"
          aria-label="Lật trang trước"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        {/* STPAGEFLIP SOFT-PAPER CORNER-CURL BOOK WRAPPER */}
        {errorMsg ? (
          <div className="rounded-2xl bg-[#FAF5EC] p-8 text-center text-[#221A14] shadow-xl">
            <BookOpen className="mx-auto h-10 w-10 text-[#8E2C2C]" />
            <p className="mt-3 font-medium">{errorMsg}</p>
          </div>
        ) : loading ? (
          <div className="flex flex-col items-center gap-3 text-sm text-[#DEC9A6]">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E5B968] border-t-transparent" />
            <span className="font-serif italic">Đang mở từng trang sách...</span>
          </div>
        ) : (
          <div
            className="relative flex items-center justify-center rounded-xl bg-[#3D2518] p-2.5 shadow-[0_34px_80px_-14px_rgba(0,0,0,0.85)] ring-1 ring-white/10"
            onMouseMove={(e) => {
              if (paperTheme !== 'night') return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.clientX - rect.left;
              const y = e.clientY - rect.top;
              if (spotlightRafRef.current) return;
              spotlightRafRef.current = window.requestAnimationFrame(() => {
                spotlightRafRef.current = 0;
                const el = spotlightRef.current;
                if (!el) return;
                el.style.opacity = '1';
                el.style.background = `radial-gradient(circle 240px at ${x}px ${y}px, rgba(255, 242, 200, 0.46) 0%, rgba(255, 218, 142, 0.22) 38%, rgba(255, 198, 110, 0.06) 64%, transparent 82%)`;
              });
            }}
            onMouseLeave={() => {
              if (spotlightRafRef.current) {
                window.cancelAnimationFrame(spotlightRafRef.current);
                spotlightRafRef.current = 0;
              }
              if (spotlightRef.current) {
                spotlightRef.current.style.opacity = '0';
              }
            }}
          >
            {/* Bright Night-Mode Cursor Reading Spotlight (direct DOM + RAF, zero re-renders) */}
            {paperTheme === 'night' && (
              <div
                ref={spotlightRef}
                className="pointer-events-none absolute inset-2.5 z-30 rounded-md transition-opacity duration-150"
                style={{
                  opacity: 0,
                  mixBlendMode: 'screen',
                }}
              />
            )}

            {/* Center-Spine Enchanted Bookmark (runs cleanly inside center gutter, ZERO text overlap!) */}
            {activeBookmark && currentPage > 1 && (
              <div className="pointer-events-none absolute inset-y-0 left-1/2 z-30 -translate-x-1/2 flex flex-col items-center">
                <div className="-mt-2.5 h-3 w-5 rounded-t-full border border-[#F5D680] bg-gradient-to-b from-[#FFEAA6] to-[#B88428] shadow" />
                {!isMobile && (
                  <div className="w-[3px] flex-1 bg-gradient-to-b from-[#E5BD60] via-[#C89632] to-[#E5BD60] opacity-85 shadow-[0_0_6px_rgba(0,0,0,0.45)]" />
                )}
                <div className={isMobile ? '-mt-1' : '-mt-2 translate-y-4'}>
                  <DecorativeBookmark
                    styleId={activeBookmark.style}
                    size={isMobile ? 'sm' : 'md'}
                  />
                </div>
              </div>
            )}

            {/* StPageFlip Mount Container */}
            <div
              ref={flipContainerRef}
              className={`stf-host ${selectMode ? 'select-text cursor-text' : ''}`}
              onMouseDownCapture={(e) => {
                if (selectMode && (e.target as HTMLElement).closest('.stf-body')) {
                  e.stopPropagation();
                }
              }}
              onMouseUp={handleStageMouseUp}
            />
          </div>
        )}

        {/* Right Arrow */}
        <button
          type="button"
          onClick={goNext}
          disabled={currentPage >= totalPages}
          className="hidden sm:flex ml-3 h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/30 text-[#F5EAD6] transition hover:bg-black/55 disabled:opacity-20"
          aria-label="Lật trang sau"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Bottom Scrubber */}
      <footer className="border-t border-white/10 bg-black/35 px-4 sm:px-6 py-2 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              disabled={currentPage <= 1}
              className="flex sm:hidden h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <form
              onSubmit={handleJumpForm}
              className="flex items-center gap-1.5 text-xs"
            >
              <span className="text-[#CBB89E]">Trang</span>
              <input
                type="number"
                min={1}
                max={totalPages}
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                className="w-16 rounded-md border border-white/20 bg-white/10 px-2 py-1 text-center text-xs text-white focus:border-[#E5B968] focus:outline-none"
              />
              <span className="text-[#CBB89E]">/ {totalPages}</span>
            </form>

            <button
              type="button"
              onClick={goNext}
              disabled={currentPage >= totalPages}
              className="flex sm:hidden h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-1 items-center gap-3 min-w-[160px]">
            <input
              type="range"
              min={1}
              max={totalPages}
              value={currentPage}
              onChange={(e) => jumpToPage(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer accent-[#D4A857]"
              aria-label="Thanh tiến độ trang sách"
            />
            <span className="w-10 text-right font-mono text-xs text-[#E5B968]">
              {progressPercent}%
            </span>
            {totalPages > currentPage && (
              <span className="hidden md:inline shrink-0 text-[11px] text-[#CBB89E]">
                · ~{Math.max(1, Math.round((totalPages - currentPage) * 1.1))} phút còn lại
              </span>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
