export type BookmarkStyleId =
  | 'sunset-magnetic'
  | 'vangogh-starry'
  | 'little-prince'
  | 'mystic-moon'
  | 'monet-sunrise'
  | 'crystal-butterfly'
  | 'silver-jade-hook'
  | 'golden-feather'
  | 'sakura-cat-chain';

export interface BookmarkEntry {
  id: string;
  page: number;
  style: BookmarkStyleId;
  note?: string;
  createdAt: number;
}

export interface TocItem {
  title: string;
  page: number;
  level: number;
}

export interface BookTextData {
  id: string;
  sourcePages: number;
  chapters: { title: string; paragraphIndex: number }[];
  paragraphs: string[];
}

export interface BookSeriesInfo {
  id: string;
  name: string;
  order: number;
  boxColor: string;
  boxAccent: string;
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  genre: string;
  year?: string;
  description: string;
  coverUrl?: string;
  pdfUrl?: string;
  textUrl?: string;
  isCustom?: boolean;
  spineColor: string;
  spineAccent: string;
  spineTextColor: string;
  totalPages: number;
  addedAt: number;
  series?: BookSeriesInfo;
  cabinetIndex?: 0 | 1 | 2;
}

export interface QuoteEntry {
  id: string;
  page: number;
  text: string;
  note?: string;
  createdAt: number;
}

export interface FlashcardEntry {
  id: string;
  page: number;
  front: string; // Khái niệm / Câu hỏi / Từ mới
  back: string; // Giải thích / Bài học / Ghi nhớ
  mastered?: boolean;
  createdAt: number;
}

export interface BookProgress {
  bookId: string;
  currentPage: number;
  bookmarkedPage: number | null;
  bookmarkStyle: BookmarkStyleId;
  bookmarks: BookmarkEntry[];
  firstOpenedAt: number | null;
  lastReadAt: number | null;
  isFinished: boolean;
  finishedAt: number | null;
  totalPages: number;
  isFavorite?: boolean;
  rating?: number; // 1 to 5 stars
  review?: string;
  quotes?: QuoteEntry[];
  flashcards?: FlashcardEntry[];
  chapterSummaries?: Record<string, string>;
  readingSeconds?: number;
  readDates?: string[]; // YYYY-MM-DD dates when user read this book
}

export type ShelfViewMode = 'cover' | 'spine';
export type LibraryTab = 'all' | 'reading' | 'finished';
export type PaperTheme = 'cream' | 'white' | 'sepia' | 'night';
export type ReaderFontId =
  | 'newsreader'
  | 'lora'
  | 'merriweather'
  | 'be-vietnam'
  | 'cormorant';
