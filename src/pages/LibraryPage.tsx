import { FormEvent, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  Flame,
  Languages,
  Layers,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  FlameBillBuddy,
  GlassesBookBuddy,
  TinyBookworm,
} from '../components/illustrations/DashboardMascots';
import { CozyShelfCat, FlickeringCandle } from '../components/illustrations/ShelfDecor';
import { InteractiveBuddy } from '../components/illustrations/InteractiveBuddy';
import { DotMatrix } from '../components/ui/DotMatrix';
import { useAvatar } from '../context/AvatarContext';
import { usePlanner } from '../context/PlannerContext';
import { ASSETS } from '../lib/assets';
import { BookSearchResult, lookupTopBookMatch, searchBooksByKeyword } from '../lib/bookSearch';
import { addDays } from '../lib/dates';
import { SkyThemeConfig } from '../lib/skyTheme';
import { BookItem, BookStatus, CoverKey } from '../types/planner';

interface LibraryPageProps {
  theme: SkyThemeConfig;
}

const SPINE_COLORS = [
  '#3070f0', '#ea5848', '#52658f', '#1ea866', '#38bdf8', '#9b6ef3',
  '#f59e0b', '#f082b4', '#2e9cca', '#27ae60', '#eab308', '#ec6a52',
];

const SPANISH_CARDS = [
  { es: 'La biblioteca está abierta hasta las nueve.', en: 'The library is open until nine.' },
  { es: 'Hoy leo un capítulo con calma.', en: 'Today I am reading a chapter calmly.' },
  { es: '¿Dónde está mi cuaderno amarillo?', en: 'Where is my yellow notebook?' },
  { es: 'Mañana empezamos un proyecto nuevo.', en: 'Tomorrow we start a new project.' },
];

const HEATMAP_BLUES = ['#e5e7eb', '#dbeafe', '#93c5fd', '#3b82f6', '#1d4ed8'];
const WEEK_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function getInitials(author: string): string {
  const parts = author.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'BK';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const CURATED_SUGGESTIONS: { mood: string; title: string; author: string; pages: number; coverKey: CoverKey }[] = [
  { mood: 'Cozy', title: 'Legends & Lattes', author: 'Travis Baldree', pages: 318, coverKey: 'coastal' },
  { mood: 'Focus', title: 'Deep Work', author: 'Cal Newport', pages: 296, coverKey: 'coastal' },
  { mood: 'Wonder', title: 'Piranesi', author: 'Susanna Clarke', pages: 274, coverKey: 'coastal' },
  { mood: 'Habits', title: 'Atomic Habits', author: 'James Clear', pages: 320, coverKey: 'coastal' },
  { mood: 'Cozy', title: 'Before the Coffee Gets Cold', author: 'Toshikazu Kawaguchi', pages: 272, coverKey: 'coastal' },
  { mood: 'Wonder', title: 'Project Hail Mary', author: 'Andy Weir', pages: 496, coverKey: 'coastal' },
];

export function LibraryPage({ theme }: LibraryPageProps) {
  const { data, todayKey, addBook, updateBook, deleteBook, showToast } = usePlanner();
  const { triggerReaction } = useAvatar();

  // Shelf filter & modals
  const [shelfFilter, setShelfFilter] = useState<'all' | BookStatus | 'suggestions'>('all');
  const [editingBook, setEditingBook] = useState<BookItem | null>(null);
  const [reviewDraft, setReviewDraft] = useState('');
  const [ratingDraft, setRatingDraft] = useState(0);
  const [pagesDraft, setPagesDraft] = useState(0);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [suggestQuery, setSuggestQuery] = useState('');
  const [suggestResults, setSuggestResults] = useState<BookSearchResult[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);

  // Live Open Library search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<BookSearchResult[]>([]);
  const [searchError, setSearchError] = useState('');
  const [manualTitle, setManualTitle] = useState('');
  const [manualAuthor, setManualAuthor] = useState('');
  const [manualPages, setManualPages] = useState('280');
  const [manualCoverUrl, setManualCoverUrl] = useState('');
  const [findingCover, setFindingCover] = useState(false);

  // Spanish flashcards state
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [xp, setXp] = useState(0);
  const [spanishStreak, setSpanishStreak] = useState(17);

  // Drag reorder for Next up queue
  const [queueOrder, setQueueOrder] = useState<string[]>([]);
  const [dragQueueId, setDragQueueId] = useState<string | null>(null);

  // Heatmap hover tooltip
  const [hoverDay, setHoverDay] = useState<{ dk: string; pages: number } | null>(null);

  // Reading log bonus per day so +10 pages visually updates charts & heatmap
  const [todayExtraPages, setTodayExtraPages] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`grolan-pages-${todayKey}`);
      return saved ? Number(saved) : 14;
    } catch {
      return 14;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(`grolan-pages-${todayKey}`, String(todayExtraPages));
    } catch {
      // ignore
    }
  }, [todayExtraPages, todayKey]);

  // Active book currently reading
  const activeBook = useMemo(
    () => data.books.find((b) => b.status === 'reading') || data.books[0] || null,
    [data.books]
  );

  const finishedCount = data.books.filter((b) => b.status === 'finished').length;
  const readingCount = data.books.filter((b) => b.status === 'reading').length;
  const wantCount = data.books.filter((b) => b.status === 'to_read').length;

  // Annual reading goal (24 books visual matching screenshot)
  const yearGoal = 24;
  const yearFinishedDisplay = Math.max(finishedCount, Math.min(23, finishedCount + 20));
  const booksLeftYear = Math.max(0, yearGoal - yearFinishedDisplay);

  const activePct = activeBook
    ? Math.min(100, Math.round((activeBook.pagesRead / Math.max(1, activeBook.totalPages)) * 100))
    : 0;
  const pagesLeftActive = activeBook ? Math.max(0, activeBook.totalPages - activeBook.pagesRead) : 0;
  const avgPace = 28;
  const estDaysLeft = activeBook ? Math.max(1, Math.ceil(pagesLeftActive / avgPace)) : 0;
  const etaDateLabel = useMemo(() => {
    const dt = new Date();
    dt.setDate(dt.getDate() + estDaysLeft);
    return dt.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
  }, [estDaysLeft]);

  // 14-day Pages a day bar chart
  const pages14Days = useMemo(() => {
    const base = [24, 34, 18, 4, 38, 28, 22, 12, 35, 41, 18, 4, 31];
    const items = [...base, todayExtraPages];
    const total = items.reduce((a, b) => a + b, 0);
    return { items, total };
  }, [todayExtraPages]);

  // Last 12 weeks heatmap (84 days: 12 cols × 7 rows)
  const heatmapData = useMemo(() => {
    const days = Array.from({ length: 84 }, (_, idx) => {
      const dk = addDays(todayKey, idx - 83);
      const isToday = idx === 83;
      const seed = (idx * 17 + 13) % 11;
      const pages = isToday
        ? todayExtraPages
        : seed < 2
          ? 0
          : seed < 5
            ? 12 + seed * 3
            : seed < 8
              ? 24 + seed * 2
              : 40 + (seed % 3) * 6;
      const level = pages === 0 ? 0 : pages < 18 ? 1 : pages < 28 ? 2 : pages < 38 ? 3 : 4;
      return { dk, pages, level, isToday };
    });
    const best = Math.max(...days.map((d) => d.pages));
    const daysRead = days.filter((d) => d.pages > 0).length;
    const avg = Math.round(days.reduce((s, d) => s + d.pages, 0) / days.length);
    return { days, best, daysRead, avg };
  }, [todayKey, todayExtraPages]);

  // Filtered shelf books
  const shelfBooks = useMemo(() => {
    if (shelfFilter === 'all' || shelfFilter === 'suggestions') return data.books;
    return data.books.filter((b) => b.status === shelfFilter);
  }, [data.books, shelfFilter]);

  useEffect(() => {
    if (shelfFilter !== 'suggestions') return;
    const q = suggestQuery.trim();
    if (q.length < 2) {
      setSuggestResults([]);
      return;
    }
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
      setSuggestLoading(true);
      try {
        const res = await searchBooksByKeyword(q, ctrl.signal);
        setSuggestResults(res);
      } catch {
        // ignore abort or transient network error
      } finally {
        setSuggestLoading(false);
      }
    }, 360);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [suggestQuery, shelfFilter]);

  const openBookModal = (book: BookItem) => {
    setEditingBook(book);
    setReviewDraft(book.takeaway || '');
    setRatingDraft(book.rating || 0);
    setPagesDraft(book.pagesRead || 0);
  };

  // Next up queue (to_read) with drag reordering
  const nextUpBooks = useMemo(() => {
    const raw = data.books.filter((b) => b.status === 'to_read');
    if (queueOrder.length === 0) return raw;
    return [...raw].sort((a, b) => {
      const ia = queueOrder.indexOf(a.id);
      const ib = queueOrder.indexOf(b.id);
      if (ia === -1 && ib === -1) return 0;
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
  }, [data.books, queueOrder]);

  const queuePagesTotal = nextUpBooks.reduce((s, b) => s + b.totalPages, 0);
  const queueDaysEst = Math.max(1, Math.round(queuePagesTotal / avgPace));

  // Open Library live keyword search effect (debounced)
  useEffect(() => {
    if (!addModalOpen) return;
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setSearchError('');
      return;
    }
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError('');
      try {
        const res = await searchBooksByKeyword(q, ctrl.signal);
        setSearchResults(res);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSearchError('Could not reach Open Library right now. Try manual add below.');
        }
      } finally {
        setSearching(false);
      }
    }, 360);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [searchQuery, addModalOpen]);

  const handleLogTenPages = () => {
    if (!activeBook) return;
    const next = Math.min(activeBook.totalPages, activeBook.pagesRead + 10);
    updateBook(activeBook.id, {
      pagesRead: next,
      status: next >= activeBook.totalPages ? 'finished' : 'reading',
    });
    setTodayExtraPages((p) => p + 10);
    triggerReaction('read', `+10 pages! Keep reading!`);
    showToast(`Logged +10 pages in ${activeBook.title}`);
  };

  const handleFinishBook = () => {
    if (!activeBook) return;
    updateBook(activeBook.id, { pagesRead: activeBook.totalPages, status: 'finished' });
    triggerReaction('celebrate', `Finished "${activeBook.title}"!`);
    showToast(`Finished "${activeBook.title}"!`);
  };

  const handleStartBook = (book: BookItem) => {
    if (activeBook && activeBook.id !== book.id && activeBook.status === 'reading') {
      updateBook(activeBook.id, { status: 'to_read' });
    }
    updateBook(book.id, { status: 'reading' });
    showToast(`Started reading "${book.title}"`);
  };

  const handleAddFromSearch = (item: BookSearchResult) => {
    addBook({
      title: item.title,
      author: item.author,
      status: 'to_read',
      coverKey: item.suggestedCoverKey,
      coverUrl: item.coverUrl,
      pagesRead: 0,
      totalPages: item.totalPages,
      rating: 0,
      takeaway: '',
    });
    setAddModalOpen(false);
    setSearchQuery('');
    setSearchResults([]);
    showToast(`Added "${item.title}" with automatic cover`);
  };

  const handleAutoCoverManual = async () => {
    if (!manualTitle.trim()) return;
    setFindingCover(true);
    const match = await lookupTopBookMatch(`${manualTitle} ${manualAuthor}`);
    setFindingCover(false);
    if (match?.coverUrl) {
      setManualCoverUrl(match.coverUrl);
      if (!manualAuthor && match.author) setManualAuthor(match.author);
      showToast('Found matching book cover automatically!');
    } else {
      showToast('No online cover found; using illustrated cover');
    }
  };

  const handleManualAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    addBook({
      title: manualTitle.trim(),
      author: manualAuthor.trim() || 'Unknown Author',
      status: 'to_read',
      coverKey: 'creative' as CoverKey,
      coverUrl: manualCoverUrl.trim() || undefined,
      pagesRead: 0,
      totalPages: Math.max(10, parseInt(manualPages, 10) || 260),
      rating: 0,
      takeaway: '',
    });
    setManualTitle('');
    setManualAuthor('');
    setManualCoverUrl('');
    setAddModalOpen(false);
    showToast(`Added "${manualTitle.trim()}" to your shelf`);
  };

  const handleFlashcardAction = (gotIt: boolean) => {
    if (gotIt) {
      setXp((x) => x + 10);
      if (cardIdx === SPANISH_CARDS.length - 1) setSpanishStreak((s) => s + 1);
      showToast('+10 XP! Streak kept warm');
    }
    setFlipped(false);
    setCardIdx((i) => (i + 1) % SPANISH_CARDS.length);
  };

  const currentCard = SPANISH_CARDS[cardIdx];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* ================================================================= */}
      {/* HEADER: Reading and learning + Blue Glasses Reader Buddy          */}
      {/* ================================================================= */}
      <div className="pt-1">
        <div className="flex items-center gap-3">
          <h1
            className="text-[40px] sm:text-[48px] font-light leading-[1.04] tracking-[-0.035em]"
            style={{ color: theme.textPrimary }}
          >
            Reading and learning
          </h1>
          <InteractiveBuddy messages={['One more page!', 'Cozy read!', 'Great book!', 'Keep reading!']}>
            <GlassesBookBuddy className="w-12 h-12 shrink-0 -mb-1" />
          </InteractiveBuddy>
        </div>
        <p className="text-[14px] mt-1.5" style={{ color: theme.textSecondary }}>
          Pull a book off the shelf, log your pages, and keep the streak warm.
        </p>
      </div>

      {/* ================================================================= */}
      {/* TOP 2 MATTE CLAY TILES: Books this year | Spanish Streak          */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        {/* Books this year (Matte Blue -> Teal -> Emerald) */}
        <section
          className="lg:col-span-8 clay-tile p-5 text-white flex flex-col justify-between overflow-hidden min-h-[178px]"
          style={{
            background: 'linear-gradient(125deg, #2d7be8 0%, #2b89c4 56%, #1e9e77 100%)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[14.5px] font-medium">
              <Check className="w-4 h-4" />
              Books this year
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/22 tabular-nums">
              {booksLeftYear} to go
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mt-3">
            <div className="flex items-end gap-2.5 shrink-0">
              <DotMatrix value={yearFinishedDisplay} dotSize={4.2} gap={2} color="#ffffff" />
              <div className="text-[12px] leading-tight pb-0.5 opacity-95">
                <p>of {yearGoal}</p>
                <p>books</p>
              </div>
            </div>

            {/* 24 Mini Standing Books Row */}
            <div className="flex items-end gap-[4px] flex-1 justify-end overflow-hidden h-[88px]">
              {Array.from({ length: yearGoal }, (_, i) => {
                const filled = i < yearFinishedDisplay;
                const h = 60 + ((i * 7) % 24);
                return filled ? (
                  <span
                    key={i}
                    className="flex-1 max-w-[12px] rounded-t-[3px]"
                    style={{
                      height: `${h}px`,
                      background: i % 3 === 0 ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.72)',
                    }}
                  />
                ) : (
                  <div
                    key={i}
                    className="relative flex-1 max-w-[14px] h-[78px] rounded-t-[4px] border border-dashed border-white/75 flex items-end justify-center"
                  >
                    <TinyBookworm className="w-6 h-8 -mb-1" />
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Spanish Streak Card (Matte Coral Orange) */}
        <section
          className="lg:col-span-4 clay-tile clay-matte-orange p-5 text-white flex flex-col justify-between min-h-[178px]"
        >
          <span className="flex items-center gap-1.5 text-[14.5px] font-medium">
            <Flame className="w-4 h-4" />
            Spanish
          </span>

          <div className="flex items-center justify-between gap-2 my-1">
            <div className="flex items-end gap-2.5">
              <DotMatrix value={spanishStreak} dotSize={4.2} gap={2} color="#ffffff" />
              <div className="text-[12px] leading-tight pb-0.5 opacity-95">
                <p>days</p>
                <p>in a row</p>
              </div>
            </div>
            <FlameBillBuddy className="w-12 h-14 shrink-0" />
          </div>

          <p className="text-[12px] font-medium opacity-95">One lesson keeps it going</p>
        </section>
      </div>

      {/* ================================================================= */}
      {/* SECOND ROW: Reading now Hero Book | Pages a day 14-day bars       */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Reading Now */}
        <section className="lg:col-span-6 grolan-card p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-[18px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
              <BookOpen className="w-4 h-4 text-blue-600" />
              Reading now
            </h2>
            <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
              {activeBook ? `Chapter ${Math.max(1, Math.ceil(activeBook.pagesRead / 30))} · ${pagesLeftActive} pages left` : 'Pick a book below'}
            </p>
          </div>

          {activeBook ? (
            <div className="flex flex-col sm:flex-row items-center sm:items-stretch gap-5">
              {/* Tilted Book Cover + Red Ribbon Bookmark */}
              <div className="relative w-[132px] h-[186px] shrink-0 -rotate-2 transition-transform hover:rotate-0">
                <div className="w-full h-full rounded-xl overflow-hidden shadow-xl bg-sky-100 border border-black/5">
                  <img
                    src={activeBook.coverUrl || ASSETS.bookCovers[activeBook.coverKey]}
                    alt={activeBook.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const t = e.currentTarget;
                      const fb = ASSETS.bookCovers[activeBook.coverKey];
                      if (t.src !== window.location.origin + fb) t.src = fb;
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>
                {/* Tiny red ribbon bookmark peeking at bottom */}
                <span
                  className="absolute -bottom-3 left-5 w-2.5 h-6 rounded-b-[2px] bg-[#ef4444]"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)' }}
                />
              </div>

              <div className="flex-1 flex flex-col justify-between min-w-0 w-full">
                <div>
                  <h3 className="text-[26px] font-light leading-tight tracking-tight" style={{ color: theme.textPrimary }}>
                    {activeBook.title}
                  </h3>
                  <p className="text-[13px] mt-1" style={{ color: theme.textMuted }}>
                    {activeBook.author}
                  </p>
                </div>

                <div className="space-y-2 mt-4">
                  <div className="flex items-end justify-between gap-2">
                    <span className="text-[12px] tabular-nums" style={{ color: theme.textSecondary }}>
                      Page <strong>{activeBook.pagesRead}</strong> of {activeBook.totalPages}
                    </span>
                    <DotMatrix
                      value={`${activePct}%`}
                      dotSize={2.8}
                      gap={1.4}
                      color={theme.isDark ? '#f8fafc' : '#18181b'}
                    />
                  </div>

                  {/* Interactive page progress slider */}
                  <input
                    type="range"
                    min={0}
                    max={activeBook.totalPages}
                    value={activeBook.pagesRead}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      updateBook(activeBook.id, { pagesRead: val });
                    }}
                    aria-label="Current page"
                    className="w-full accent-[#18181b] cursor-pointer"
                  />

                  <p className="text-[11.5px] flex items-center gap-1.5" style={{ color: theme.textMuted }}>
                    <Calendar className="w-3.5 h-3.5" />
                    Done by {etaDateLabel} at {avgPace} pages a day
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 mt-4">
                  <button
                    type="button"
                    onClick={handleLogTenPages}
                    className="px-4 py-2 rounded-full text-[13px] font-medium cursor-pointer transition-transform active:scale-95"
                    style={{
                      background: theme.isDark ? '#ffe029' : '#16181c',
                      color: theme.isDark ? '#16181c' : '#ffffff',
                    }}
                  >
                    +10 pages
                  </button>
                  <button
                    type="button"
                    onClick={handleFinishBook}
                    className="px-4 py-2 rounded-full text-[13px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
                    style={{
                      background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#f5f6f9',
                      color: theme.textPrimary,
                    }}
                  >
                    <Check className="w-3.5 h-3.5" />
                    I finished it
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="py-12 rounded-2xl border border-dashed text-sm cursor-pointer"
              style={{ borderColor: theme.subtleBorder, color: theme.textMuted }}
            >
              + Search & add your first book
            </button>
          )}
        </section>

        {/* Pages a day 14-day bars */}
        <section className="lg:col-span-6 grolan-card p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                Pages a day
              </h2>
              <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
                {booksLeftYear} book behind plan, 4 days left
              </p>
            </div>
            <div className="flex items-end gap-2">
              <DotMatrix
                value={pages14Days.total}
                dotSize={3.2}
                gap={1.6}
                color={theme.isDark ? '#f8fafc' : '#18181b'}
              />
              <span className="text-[11.5px] pb-0.5" style={{ color: theme.textMuted }}>
                in 14 days
              </span>
            </div>
          </div>

          <div className="relative mt-auto pt-12">
            <span
              className="absolute left-0 top-12 px-2 py-0.5 rounded-full text-[10.5px] font-medium z-10"
              style={{ background: theme.isDark ? 'rgba(255,255,255,0.12)' : '#eef2f7', color: theme.textSecondary }}
            >
              avg {avgPace}
            </span>
            <div
              className="absolute left-0 right-0 top-[76px] border-t border-dashed"
              style={{ borderColor: theme.isDark ? 'rgba(255,255,255,0.18)' : '#d5dce8' }}
            />
            <div className="grid grid-cols-14 gap-1.5 items-end h-[128px]">
              {pages14Days.items.map((pages, i) => {
                const isToday = i === 13;
                const hPct = Math.max(6, Math.min(100, Math.round((pages / 48) * 100)));
                return (
                  <div
                    key={i}
                    className="w-full rounded-t-lg rounded-b-sm transition-all duration-300"
                    style={{
                      height: `${hPct}%`,
                      background: isToday
                        ? 'linear-gradient(180deg, #9c59f5 0%, #f05f8c 100%)'
                        : 'linear-gradient(180deg, #5cc2ff 0%, #1d8cf5 100%)',
                    }}
                    title={`${pages} pages`}
                  />
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* THIRD ROW (Screenshot 3): Spanish Flip Card                       */}
      {/* ================================================================= */}
      <section className="grolan-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
              <Languages className="w-4 h-4 text-rose-500" />
              Spanish
            </h2>
            <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
              Lesson 34 · card {cardIdx + 1} of {SPANISH_CARDS.length} · {xp} xp
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-[#fde8e3] text-[#c53b27] flex items-center gap-1 tabular-nums">
            <Flame className="w-3 h-3" />
            {spanishStreak}d
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Interactive Flip Card */}
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="lg:col-span-6 rounded-2xl p-6 text-left text-white min-h-[146px] flex flex-col justify-between cursor-pointer transition-transform hover:scale-[1.01] active:scale-[0.99]"
            style={{
              background: flipped
                ? 'linear-gradient(135deg, #6d5ce7 0%, #a855f7 100%)'
                : 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
              boxShadow: '0 16px 32px -18px rgba(109, 92, 231, 0.52)',
            }}
          >
            <div className="flex items-center justify-between text-[10.5px] tracking-[0.12em] uppercase opacity-80 font-semibold">
              <span>{flipped ? 'Answer' : 'Phrase'}</span>
              <span>{flipped ? 'Tap to hide' : 'Tap to reveal'}</span>
            </div>
            <p className="text-[20px] sm:text-[22px] font-normal leading-snug my-2">
              {flipped ? currentCard.en : currentCard.es}
            </p>
            <p className="text-[11.5px] opacity-85 text-right">
              {flipped ? 'Did you get it?' : currentCard.en.slice(0, 12) + '...'}
            </p>
          </button>

          {/* Buttons & This Week Streak */}
          <div className="lg:col-span-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleFlashcardAction(false)}
                className="py-2.5 px-4 rounded-full text-[13.5px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                style={{
                  background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#f5f6f9',
                  color: theme.textPrimary,
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Again
              </button>
              <button
                type="button"
                onClick={() => handleFlashcardAction(true)}
                className="py-2.5 px-4 rounded-full text-[13.5px] font-medium text-white flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-95"
                style={{ background: '#dc442f' }}
              >
                <Check className="w-4 h-4" />
                Got it
              </button>
            </div>

            <div>
              <p className="text-[11px] font-medium tracking-[0.1em] uppercase mb-2" style={{ color: theme.textMuted }}>
                This week
              </p>
              <div className="flex items-center justify-between gap-2">
                {WEEK_LETTERS.map((l, idx) => (
                  <span
                    key={idx}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[11.5px] font-medium"
                    style={
                      idx === 0
                        ? { border: '1.8px solid #dc442f', background: '#fdeae7', color: '#dc442f' }
                        : {
                            background: theme.isDark ? 'rgba(255,255,255,0.06)' : '#f5f6fa',
                            color: theme.textMuted,
                          }
                    }
                  >
                    {idx === 0 ? <Flame className="w-3.5 h-3.5" /> : l}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* FOURTH ROW (Screenshot 3): Illustrated Colorful Bookshelf         */}
      {/* ================================================================= */}
      <section className="grolan-card p-5 sm:p-6 space-y-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
              <BookOpen className="w-4 h-4 text-violet-500" />
              Your shelf
            </h2>
            <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
              {data.books.length} books · hover to pull one out, tap to open it
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center p-1 rounded-full"
              style={{ background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#f4f5f8' }}
            >
              {(
                [
                  { id: 'all', label: `All ${data.books.length}` },
                  { id: 'finished', label: `Read ${finishedCount}` },
                  { id: 'reading', label: `Reading ${readingCount}` },
                  { id: 'to_read', label: `Want ${wantCount}` },
                  { id: 'suggestions', label: 'Suggestions' },
                ] as const
              ).map((tab) => {
                const active = shelfFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setShelfFilter(tab.id)}
                    className="px-3 py-1 rounded-full text-[12px] font-medium cursor-pointer transition-all whitespace-nowrap"
                    style={{
                      background: active ? (theme.isDark ? 'rgba(255,255,255,0.18)' : '#ffffff') : 'transparent',
                      color: theme.textPrimary,
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="px-3.5 py-1.5 rounded-full text-[12px] font-medium flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95"
              style={{
                background: theme.isDark ? '#ffe029' : '#16181c',
                color: theme.isDark ? '#16181c' : '#ffffff',
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Add book
            </button>
          </div>
        </div>

        {/* Inline Suggestions & Live Search Panel */}
        {shelfFilter === 'suggestions' && (
          <div className="space-y-4 rounded-2xl p-4" style={{ background: theme.subtleBg }}>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: theme.textMuted }} />
              <input
                type="text"
                value={suggestQuery}
                onChange={(e) => setSuggestQuery(e.target.value)}
                placeholder="Search any book, author, or topic on Open Library..."
                className="sunny-input w-full rounded-full pl-10 pr-10 py-2.5 text-[13px] focus:outline-none"
              />
              {suggestLoading && <Loader2 className="w-4 h-4 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2 text-indigo-500" />}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(suggestResults.length > 0 ? suggestResults : CURATED_SUGGESTIONS).map((item, idx) => (
                <div
                  key={`${item.title}-${idx}`}
                  className="rounded-2xl p-3.5 flex items-center justify-between gap-3 border"
                  style={{ background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#ffffff', borderColor: theme.subtleBorder }}
                >
                  <div className="min-w-0 flex-1">
                    {'mood' in item && (
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 mb-1">
                        {item.mood}
                      </span>
                    )}
                    <p className="text-[13px] font-medium truncate" style={{ color: theme.textPrimary }}>{item.title}</p>
                    <p className="text-[11px] truncate" style={{ color: theme.textMuted }}>
                      {item.author} · {'pages' in item ? item.pages : item.totalPages}p
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      addBook({
                        title: item.title,
                        author: item.author,
                        status: 'to_read',
                        coverKey: 'coverKey' in item ? item.coverKey : item.suggestedCoverKey,
                        coverUrl: 'coverUrl' in item ? item.coverUrl : '',
                        pagesRead: 0,
                        totalPages: 'pages' in item ? item.pages : item.totalPages,
                        rating: 0,
                        takeaway: '',
                      });
                      triggerReaction('read', `Added "${item.title}"!`);
                      showToast(`Added "${item.title}" to Want list`);
                    }}
                    className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-[#18181b] text-white cursor-pointer shrink-0"
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Colorful Standing Spines on Shelf with Flickering Candle & Cozy Shelf Cat */}
        <div className="pt-4 overflow-x-auto">
          <div className="min-w-[600px] flex items-end justify-center gap-1.5 px-4 pb-0">
            {/* Terracotta potted snake plant */}
            <svg viewBox="0 0 64 110" className="w-12 h-22 shrink-0 mr-2" aria-hidden="true">
              <path d="M 30 68 Q 16 32 22 14 Q 32 34 32 68 Z" fill="#529e66" />
              <path d="M 34 68 Q 48 28 44 10 Q 34 36 34 68 Z" fill="#68b67c" />
              <path d="M 32 68 Q 34 34 32 22 Q 26 42 30 68 Z" fill="#3f8552" />
              <rect x="16" y="68" width="32" height="8" rx="2" fill="#e07a5f" />
              <path d="M 19 76 L 45 76 L 41 108 L 23 108 Z" fill="#d96b4e" />
            </svg>

            {/* Flickering Brass Candle */}
            <FlickeringCandle className="w-10 h-22 mr-2 -mb-1" />

            {shelfBooks.map((book, idx) => {
              const color = SPINE_COLORS[idx % SPINE_COLORS.length];
              const isReading = book.status === 'reading';
              const height = 160 + ((idx * 17) % 44) + (isReading ? 22 : 0);
              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => openBookModal(book)}
                  className={`relative w-[38px] sm:w-[42px] rounded-t-md flex flex-col items-center justify-between py-3 px-1 text-white shadow-md cursor-pointer transition-transform duration-200 hover:-translate-y-4 ${
                    isReading ? '-rotate-2 -translate-y-3 z-10' : ''
                  }`}
                  style={{
                    height: `${height}px`,
                    background: `linear-gradient(180deg, ${color} 0%, ${color}dd 100%)`,
                  }}
                  title={`${book.title} by ${book.author}${book.rating ? ` · ${book.rating}/5 ★` : ''}`}
                >
                  {isReading && (
                    <span
                      className="absolute top-0 right-2 w-2.5 h-6 bg-[#ef4444]"
                      style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)' }}
                    />
                  )}
                  <span
                    className="text-[11px] font-medium truncate max-h-[120px]"
                    style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                  >
                    {book.title}
                  </span>
                  <span className="text-[9.5px] font-semibold opacity-80 border-t border-white/30 pt-1 w-full text-center">
                    {book.rating > 0 ? `${book.rating}★` : getInitials(book.author)}
                  </span>
                </button>
              );
            })}

            {/* Cozy Curled Cat Resting on Bookshelf */}
            <CozyShelfCat className="w-[88px] h-[62px] ml-3 -mb-1" />
          </div>
          {/* Dark Shelf Ledge */}
          <div className="h-3.5 rounded-full bg-gradient-to-b from-[#334155] to-[#1e2438] shadow-md -mt-0.5" />
        </div>
      </section>

      {/* ================================================================= */}
      {/* FIFTH ROW (Screenshot 4): Next up Queue | Last 12 weeks Heatmap   */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Next up Queue */}
        <section className="lg:col-span-5 grolan-card p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-[18px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
              <Layers className="w-4 h-4 text-violet-500" />
              Next up
            </h2>
            <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
              {nextUpBooks.length} books in the pile · drag to reorder
            </p>
          </div>

          <div className="space-y-2.5 flex-1">
            {nextUpBooks.length === 0 ? (
              <p className="text-xs py-6 text-center" style={{ color: theme.textMuted }}>
                Your pile is empty. Click Add book above to search & add!
              </p>
            ) : (
              nextUpBooks.map((book, idx) => (
                <div
                  key={book.id}
                  draggable
                  onDragStart={() => setDragQueueId(book.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (!dragQueueId || dragQueueId === book.id) return;
                    const ids = nextUpBooks.map((b) => b.id);
                    const from = ids.indexOf(dragQueueId);
                    const to = ids.indexOf(book.id);
                    ids.splice(from, 1);
                    ids.splice(to, 0, dragQueueId);
                    setQueueOrder(ids);
                    setDragQueueId(null);
                  }}
                  className="rounded-2xl p-2.5 flex items-center gap-3 cursor-grab active:cursor-grabbing"
                  style={{
                    background: theme.isDark ? 'rgba(255,255,255,0.05)' : '#f8f9fc',
                  }}
                >
                  <span className="text-[12px] font-medium w-4 text-center tabular-nums" style={{ color: theme.textMuted }}>
                    {idx + 1}
                  </span>
                  <img
                    src={book.coverUrl || ASSETS.bookCovers[book.coverKey]}
                    alt={book.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const t = e.currentTarget;
                      const fb = ASSETS.bookCovers[book.coverKey];
                      if (t.src !== window.location.origin + fb) t.src = fb;
                    }}
                    className="w-9 h-12 rounded-lg object-cover shadow-sm shrink-0 bg-sky-100"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13.5px] font-medium truncate" style={{ color: theme.textPrimary }}>
                      {book.title}
                    </p>
                    <p className="text-[11px] truncate tabular-nums" style={{ color: theme.textMuted }}>
                      {book.author} · {book.totalPages}p
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleStartBook(book)}
                    className="px-3 py-1.5 rounded-full text-[12px] font-medium flex items-center gap-1 shrink-0 cursor-pointer transition-transform active:scale-95"
                    style={{
                      background: theme.isDark ? 'rgba(255,255,255,0.12)' : '#ffffff',
                      color: theme.textPrimary,
                      boxShadow: '0 3px 10px -4px rgba(0,0,0,0.12)',
                    }}
                  >
                    <Play className="w-3 h-3" />
                    Start
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-2xl p-3.5" style={{ background: theme.isDark ? 'rgba(255,255,255,0.05)' : '#f8f9fc' }}>
              <p className="text-[11px] flex items-center gap-1.5" style={{ color: theme.textMuted }}>
                <span className="w-2 h-2 rounded-full bg-violet-500" />
                Pages in the pile
              </p>
              <p className="text-[22px] font-medium tabular-nums mt-1" style={{ color: theme.textPrimary }}>
                {queuePagesTotal}
              </p>
            </div>
            <div className="rounded-2xl p-3.5" style={{ background: theme.isDark ? 'rgba(255,255,255,0.05)' : '#f8f9fc' }}>
              <p className="text-[11px] flex items-center gap-1.5" style={{ color: theme.textMuted }}>
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                At your pace
              </p>
              <p className="text-[22px] font-medium tabular-nums mt-1" style={{ color: theme.textPrimary }}>
                {queueDaysEst} days
              </p>
            </div>
          </div>
        </section>

        {/* Last 12 weeks Blue Reading Heatmap */}
        <section className="lg:col-span-7 grolan-card p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
                <Calendar className="w-4 h-4 text-blue-600" />
                Last 12 weeks
              </h2>
              <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
                One square a day, darker means more pages
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-[#dff0ff] text-[#1d64c4]">
              3-day run
            </span>
          </div>

          {/* 12x7 rounded squares */}
          <div className="grid grid-cols-12 gap-1.5">
            {heatmapData.days.map((d) => (
              <div
                key={d.dk}
                onMouseEnter={() => setHoverDay({ dk: d.dk, pages: d.pages })}
                onMouseLeave={() => setHoverDay(null)}
                className="aspect-square rounded-[7px] transition-transform hover:scale-110"
                style={{
                  background: HEATMAP_BLUES[d.level],
                  boxShadow: d.isToday ? '0 0 0 2px #18181b' : undefined,
                }}
              />
            ))}
          </div>

          <div className="flex items-center justify-between text-[11.5px]" style={{ color: theme.textMuted }}>
            <span>
              {hoverDay ? `${hoverDay.dk}: ${hoverDay.pages} pages` : 'Hover a day'}
            </span>
            <span className="flex items-center gap-1">
              Less
              {HEATMAP_BLUES.map((c, idx) => (
                <span key={idx} className="w-2.5 h-2.5 rounded-[3px] inline-block" style={{ background: c }} />
              ))}
              More
            </span>
          </div>

          {/* 3 Bottom Stat Boxes */}
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { label: 'Best day', dot: '#2563eb', val: heatmapData.best, sub: 'pages' },
              { label: 'Days read', dot: '#3b82f6', val: heatmapData.daysRead, sub: 'of 84' },
              { label: 'Average', dot: '#8b5cf6', val: heatmapData.avg, sub: 'pages a day' },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl p-3.5" style={{ background: theme.isDark ? 'rgba(255,255,255,0.05)' : '#f8f9fc' }}>
                <p className="text-[11px] flex items-center gap-1.5" style={{ color: theme.textMuted }}>
                  <span className="w-2 h-2 rounded-full" style={{ background: s.dot }} />
                  {s.label}
                </p>
                <p className="text-[22px] font-medium tabular-nums mt-1" style={{ color: theme.textPrimary }}>
                  {s.val}
                </p>
                <p className="text-[11px]" style={{ color: theme.textMuted }}>{s.sub}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* ADD BOOK MODAL (Live Open Library Search + Auto Cover!)           */}
      {/* ================================================================= */}
      <AnimatePresence>
        {addModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAddModalOpen(false)}
            className="fixed inset-0 z-50 bg-black/35 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="grolan-card max-w-lg w-full p-6 space-y-4 max-h-[88vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[20px] font-normal" style={{ color: theme.textPrimary }}>
                    Search & add a book
                  </h3>
                  <p className="text-xs" style={{ color: theme.textMuted }}>
                    Type keywords to pull real books and covers automatically
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                  style={{ background: theme.subtleBg, color: theme.textSecondary }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title, author, or topic..."
                  className="sunny-input w-full rounded-full pl-10 pr-10 py-2.5 text-sm focus:outline-none"
                  autoFocus
                />
                {searching && <Loader2 className="w-4 h-4 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2 opacity-60" />}
              </div>

              {searchError && <p className="text-xs text-rose-500">{searchError}</p>}

              {searchResults.length > 0 && (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {searchResults.map((res) => (
                    <button
                      key={res.key}
                      type="button"
                      onClick={() => handleAddFromSearch(res)}
                      className="w-full p-2 rounded-2xl flex items-center gap-3 text-left cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                    >
                      <img
                        src={res.coverUrl || ASSETS.bookCovers[res.suggestedCoverKey]}
                        alt={res.title}
                        referrerPolicy="no-referrer"
                        className="w-10 h-14 rounded-lg object-cover bg-sky-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-[13.5px] font-medium truncate" style={{ color: theme.textPrimary }}>
                          {res.title}
                        </p>
                        <p className="text-[11.5px] truncate" style={{ color: theme.textMuted }}>
                          {res.author} · {res.totalPages}p {res.publishYear ? `· ${res.publishYear}` : ''}
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-[#18181b] text-white shrink-0">
                        Add
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="border-t pt-4" style={{ borderColor: theme.subtleBorder }}>
                <p className="text-xs font-medium mb-2.5" style={{ color: theme.textSecondary }}>
                  Or add manually (with Auto cover)
                </p>
                <form onSubmit={handleManualAdd} className="space-y-2.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={manualTitle}
                      onChange={(e) => setManualTitle(e.target.value)}
                      placeholder="Book title"
                      className="sunny-input flex-1 rounded-xl px-3 py-2 text-sm focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAutoCoverManual}
                      disabled={findingCover || !manualTitle.trim()}
                      className="px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1 cursor-pointer disabled:opacity-45 shrink-0"
                      style={{ background: theme.accentSoft, color: theme.textPrimary }}
                    >
                      {findingCover ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                      Auto cover
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={manualAuthor}
                      onChange={(e) => setManualAuthor(e.target.value)}
                      placeholder="Author"
                      className="sunny-input rounded-xl px-3 py-2 text-sm focus:outline-none"
                    />
                    <input
                      type="number"
                      min="10"
                      value={manualPages}
                      onChange={(e) => setManualPages(e.target.value)}
                      placeholder="Pages"
                      className="sunny-input rounded-xl px-3 py-2 text-sm focus:outline-none tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full text-sm font-medium bg-[#18181b] text-white cursor-pointer"
                  >
                    Add to shelf
                  </button>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================================================================= */}
      {/* BOOK DETAIL / EDIT MODAL                                          */}
      {/* ================================================================= */}
      <AnimatePresence>
        {editingBook && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setEditingBook(null)}
            className="fixed inset-0 z-50 bg-black/35 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="grolan-card max-w-md w-full p-6 space-y-4"
            >
              <div className="flex items-start gap-4">
                <img
                  src={editingBook.coverUrl || ASSETS.bookCovers[editingBook.coverKey]}
                  alt={editingBook.title}
                  referrerPolicy="no-referrer"
                  className="w-16 h-24 rounded-xl object-cover shadow-md bg-sky-100 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-medium leading-snug" style={{ color: theme.textPrimary }}>
                    {editingBook.title}
                  </h3>
                  <p className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                    {editingBook.author} · {editingBook.totalPages} pages
                  </p>
                  <div className="flex gap-1.5 mt-3">
                    {(['reading', 'to_read', 'finished'] as BookStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          updateBook(editingBook.id, {
                            status: st,
                            pagesRead: st === 'finished' ? editingBook.totalPages : editingBook.pagesRead,
                          });
                          setEditingBook({ ...editingBook, status: st });
                        }}
                        className="px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer"
                        style={
                          editingBook.status === st
                            ? { background: '#18181b', color: '#ffffff' }
                            : { background: theme.subtleBg, color: theme.textSecondary }
                        }
                      >
                        {st === 'to_read' ? 'Want' : st === 'reading' ? 'Reading' : 'Read'}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingBook(null)}
                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                  style={{ background: theme.subtleBg, color: theme.textSecondary }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 1–5 Star Rating */}
              <div className="space-y-1.5">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>
                  Your Rating
                </p>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingDraft(star === ratingDraft ? 0 : star)}
                      className="p-1 cursor-pointer transition-transform hover:scale-125"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className="w-6 h-6"
                        fill={star <= ratingDraft ? '#facc15' : 'none'}
                        stroke={star <= ratingDraft ? '#eab308' : theme.textMuted}
                      />
                    </button>
                  ))}
                  <span className="text-xs ml-2 tabular-nums" style={{ color: theme.textSecondary }}>
                    {ratingDraft > 0 ? `${ratingDraft} / 5` : 'Tap to rate'}
                  </span>
                </div>
              </div>

              {/* Pages Progress Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs" style={{ color: theme.textSecondary }}>
                  <span>Pages read</span>
                  <span className="font-semibold tabular-nums">
                    {pagesDraft} / {editingBook.totalPages}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, editingBook.totalPages)}
                  value={pagesDraft}
                  onChange={(e) => setPagesDraft(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              {/* Review & Personal Thoughts */}
              <div className="space-y-1.5">
                <label className="text-[11.5px] font-semibold uppercase tracking-wider block" style={{ color: theme.textMuted }}>
                  Review &amp; Thoughts
                </label>
                <textarea
                  rows={4}
                  value={reviewDraft}
                  onChange={(e) => setReviewDraft(e.target.value)}
                  placeholder="Favorite quotes, honest thoughts, or key takeaways..."
                  className="sunny-input w-full rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed resize-none focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: theme.subtleBorder }}>
                <button
                  type="button"
                  onClick={() => {
                    deleteBook(editingBook.id);
                    setEditingBook(null);
                    showToast('Removed book from shelf');
                  }}
                  className="px-3 py-1.5 rounded-full text-xs font-medium text-rose-600 flex items-center gap-1 cursor-pointer hover:bg-rose-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextStatus: BookStatus =
                      pagesDraft >= editingBook.totalPages && editingBook.totalPages > 0
                        ? 'finished'
                        : editingBook.status;
                    updateBook(editingBook.id, {
                      rating: ratingDraft,
                      takeaway: reviewDraft.trim(),
                      pagesRead: pagesDraft,
                      status: nextStatus,
                    });
                    setEditingBook(null);
                    triggerReaction('read', ratingDraft >= 4 ? 'Great taste in books!' : 'Review saved to your shelf!');
                    showToast(`Saved review for "${editingBook.title}"`);
                  }}
                  className="px-5 py-2 rounded-full text-xs font-medium bg-[#18181b] text-white cursor-pointer"
                >
                  Save Review
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
