import { CSSProperties, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Flame,
  Heart,
  ImagePlus,
  Music,
  Palette,
  PenLine,
  Plus,
  RefreshCw,
  Search,
  Smile,
  Sparkles,
  Sprout,
  Star,
  Trash2,
  TrendingUp,
  Type,
  X,
} from 'lucide-react';
import { useAvatar } from '../context/AvatarContext';
import { usePlanner } from '../context/PlannerContext';
import { DotMatrix } from '../components/ui/DotMatrix';
import {
  JournalPencilBuddy,
  MoodFaceIcon,
  PaperSailboat,
} from '../components/illustrations/DashboardMascots';
import { InteractiveBuddy } from '../components/illustrations/InteractiveBuddy';
import { addDays, formatReadableDate } from '../lib/dates';
import { detectMoodFromText } from '../lib/quickAdd';
import { playChime } from '../lib/sound';
import { SkyThemeConfig } from '../lib/skyTheme';
import { JournalEntry, MoodType } from '../types/planner';

interface JournalPageProps {
  theme: SkyThemeConfig;
}

interface MoodMeta {
  key: MoodType;
  label: string;
  score: number;
  color: string;
  barColor: string;
}

const MOOD_LIST: MoodMeta[] = [
  { key: 'low', label: 'Rough', score: 1, color: '#ef4444', barColor: '#ef4444' },
  { key: 'tired', label: 'Low', score: 2, color: '#f98462', barColor: '#f98462' },
  { key: 'steady', label: 'Okay', score: 3, color: '#ffd447', barColor: '#f5b82e' },
  { key: 'calm', label: 'Good', score: 4, color: '#2196f3', barColor: '#2196f3' },
  { key: 'radiant', label: 'Great', score: 5, color: '#1ca866', barColor: '#1ca866' },
];

const MOOD_BY_KEY: Record<MoodType, MoodMeta> = MOOD_LIST.reduce(
  (acc, m) => {
    acc[m.key] = m;
    return acc;
  },
  {} as Record<MoodType, MoodMeta>
);

const BASE_PROMPTS = [
  'What small moment brightened your morning?',
  'What are you proud of letting go of today?',
  'Describe a sound, scent, or light you want to remember.',
  'What feels light and effortless this week?',
  'Who made your day gentler, and how?',
];

const PROMPT_OPENERS = [
  'What surprised you about',
  'Write three honest lines about',
  'What small detail stood out in',
  'If you could keep one feeling from',
  'What did you quietly learn from',
  'How would future-you describe',
  'What made you pause and smile during',
  'What deserves a gentler pace around',
  'What helped you feel grounded through',
  'What unspoken win appeared inside',
];

const PROMPT_TOPICS = [
  'your morning routine',
  'a conversation you had',
  'something you finished',
  'a moment of quiet',
  'your energy right now',
  'a place you visited',
  'a habit you are building',
  'a challenge you met',
  'something you noticed outside',
  'the way you rested',
  'a song or story',
  'your focus this week',
];

const PROMPT_CLOSERS = [
  'today?',
  'that you want to remember?',
  'and why did it matter?',
  'without judging it?',
  'in just a few cozy sentences?',
  'if you wrote it as a postcard?',
  'that felt unexpectedly comforting?',
  'and what comes next?',
  'from a kinder angle?',
];

const GENERATED_PROMPTS: string[] = [];
for (let c = 0; c < PROMPT_CLOSERS.length; c++) {
  for (let t = 0; t < PROMPT_TOPICS.length; t++) {
    for (let o = 0; o < PROMPT_OPENERS.length; o++) {
      GENERATED_PROMPTS.push(`${PROMPT_OPENERS[(o + t) % PROMPT_OPENERS.length]} ${PROMPT_TOPICS[(t + c * 3) % PROMPT_TOPICS.length]} ${PROMPT_CLOSERS[(c + o) % PROMPT_CLOSERS.length]}`);
    }
  }
}

const PROMPTS = [...BASE_PROMPTS, ...GENERATED_PROMPTS];

const DEFAULT_FILTER_TAGS = ['work', 'win', 'rest', 'friends', 'weekend', 'writing', 'boundaries'];

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const FLOWER_PALETTES = [
  { petal: '#ffd447', center: '#f59e0b' }, // yellow daisy
  { petal: '#ff8da1', center: '#ffe066' }, // pink blossom
  { petal: '#9a78f7', center: '#ffd447' }, // purple cosmos
  { petal: '#5ab4f5', center: '#fde047' }, // sky bluebell
  { petal: '#fb825a', center: '#fff3a1' }, // coral flower
];

const GARDEN_STORAGE_KEY = 'grolan-focus-garden-v1';
const SPOTIFY_STORAGE_KEY = 'grolan-spotify-playlists-v1';
const DIARY_EXTRAS_KEY = 'grolan-diary-extras-v1';
const FAV_PROMPTS_KEY = 'grolan-fav-prompts-v1';
const CUSTOM_PROMPTS_KEY = 'grolan-custom-prompts-v1';

const DIARY_FONTS: { id: string; label: string; family: string }[] = [
  { id: 'sans', label: 'Clean', family: '"Plus Jakarta Sans", system-ui, sans-serif' },
  { id: 'serif', label: 'Classic', family: '"Playfair Display", Georgia, serif' },
  { id: 'hand', label: 'Journal', family: '"Caveat", cursive' },
  { id: 'script', label: 'Cursive', family: '"Dancing Script", cursive' },
  { id: 'mono', label: 'Typewriter', family: '"JetBrains Mono", monospace' },
];

const PAPER_TEXTURES: { id: 'plain' | 'lined' | 'grid' | 'warm'; label: string }[] = [
  { id: 'plain', label: 'Plain' },
  { id: 'lined', label: 'Lined' },
  { id: 'grid', label: 'Dot/Grid' },
  { id: 'warm', label: 'Warm Paper' },
];

function getPaperStyle(texture: 'plain' | 'lined' | 'grid' | 'warm' | undefined, isDark: boolean): CSSProperties {
  if (texture === 'lined') {
    return {
      backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#fffdf7',
      backgroundImage: `repeating-linear-gradient(to bottom, transparent, transparent 25px, ${isDark ? 'rgba(255,255,255,0.09)' : 'rgba(100,116,139,0.16)'} 26px)`,
    };
  }
  if (texture === 'grid') {
    return {
      backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#fcfdff',
      backgroundImage: `radial-gradient(${isDark ? 'rgba(255,255,255,0.18)' : 'rgba(100,116,139,0.22)'} 1px, transparent 1px)`,
      backgroundSize: '18px 18px',
    };
  }
  if (texture === 'warm') {
    return {
      backgroundColor: isDark ? '#2a251d' : '#fbf3e2',
    };
  }
  return {
    backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#fafbfd',
  };
}

const DIARY_STICKERS: { id: string; label: string; bg: string; color: string }[] = [
  { id: 'sunny', label: 'Sunny Day', bg: '#fef3c7', color: '#b45309' },
  { id: 'heart', label: 'Grateful', bg: '#ffe4e6', color: '#be123c' },
  { id: 'sparkle', label: 'Magic', bg: '#f3e8ff', color: '#7e22ce' },
  { id: 'coffee', label: 'Cozy Brew', bg: '#ffedd5', color: '#9a3412' },
  { id: 'bloom', label: 'Growing', bg: '#dcfce7', color: '#15803d' },
  { id: 'calm', label: 'Peaceful', bg: '#e0f2fe', color: '#0369a1' },
  { id: 'win', label: 'Small Win', bg: '#fef9c3', color: '#854d0e' },
  { id: 'rest', label: 'Rest Day', bg: '#e0e7ff', color: '#3730a3' },
  { id: 'love', label: 'Self Love', bg: '#fce7f3', color: '#9d174d' },
  { id: 'music', label: 'Good Vibes', bg: '#ccfbf1', color: '#0f766e' },
];

interface DiaryExtra {
  fontId: string;
  imageDataUrl: string;
  stickers: string[];
  fontSizePx?: number;
  textColor?: string;
  paperTexture?: 'plain' | 'lined' | 'grid' | 'warm';
}

interface SavedSpotifyItem {
  id: string;
  title: string;
  spotifyType: 'playlist' | 'album' | 'track' | 'episode' | 'show';
  spotifyId: string;
}

const DEFAULT_SPOTIFY_ITEMS: SavedSpotifyItem[] = [
  { id: 'sp-lofi', title: 'Lofi Beats', spotifyType: 'playlist', spotifyId: '37i9dQZF1DWWQRwui0ExPn' },
  { id: 'sp-piano', title: 'Peaceful Piano', spotifyType: 'playlist', spotifyId: '37i9dQZF1DX4sWSpwq3LiO' },
];

const ALLOWED_SPOTIFY_TYPES = new Set(['playlist', 'album', 'track', 'episode', 'show']);

function parseSpotifyUrl(raw: string): { type: SavedSpotifyItem['spotifyType']; id: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'open.spotify.com') return null;
    const parts = parsed.pathname.split('/').filter(Boolean);
    // Support optional /intl-xx/ segment
    const startIdx = parts[0]?.startsWith('intl-') ? 1 : 0;
    const type = parts[startIdx]?.toLowerCase();
    const id = parts[startIdx + 1];
    if (!type || !id || !ALLOWED_SPOTIFY_TYPES.has(type)) return null;
    if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return null;
    return { type: type as SavedSpotifyItem['spotifyType'], id };
  } catch {
    return null;
  }
}

const MOOD_BANNER_THEMES: Record<MoodType, { bg: string; note: string; sound: 'moodLow' | 'moodOkay' | 'moodGreat' }> = {
  low: {
    bg: 'linear-gradient(120deg, #4b5c8a 0%, #7d4762 55%, #b84252 100%)',
    note: 'Take it gently today — small steps count.',
    sound: 'moodLow',
  },
  tired: {
    bg: 'linear-gradient(120deg, #54629b 0%, #7c609c 55%, #b5736e 100%)',
    note: 'Rest is productive too. Breathe slow.',
    sound: 'moodLow',
  },
  steady: {
    bg: 'linear-gradient(120deg, #5d8f7e 0%, #9b9d56 58%, #d69641 100%)',
    note: 'Grounded, steady, and right on pace.',
    sound: 'moodOkay',
  },
  calm: {
    bg: 'linear-gradient(120deg, #3c86e0 0%, #4b94d4 52%, #2fa39a 100%)',
    note: 'Clear skies and a calm mind today.',
    sound: 'moodOkay',
  },
  radiant: {
    bg: 'linear-gradient(120deg, #27a373 0%, #e09134 52%, #df5b86 100%)',
    note: 'Shining bright! Save this feeling.',
    sound: 'moodGreat',
  },
};

function hashStr(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Return null for unlogged dates so charts & Year Dots show only real user entries */
function seededYearMood(_dateKey: string): MoodType | null {
  return null;
}

function shortDayMonth(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${dt.getDate()} ${dt.toLocaleDateString('en-US', { month: 'short' })}`;
}

function longWeekdayDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

function dateKeyFromYMD(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function JournalPage({ theme }: JournalPageProps) {
  const {
    data,
    todayKey,
    getHealthLog,
    updateHealthLog,
    setYearMood,
    setGratitude,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    showToast,
  } = usePlanner();
  const { setLookingAway } = useAvatar();

  const todayHealth = getHealthLog(todayKey);
  const currentMood: MoodType = data.yearMoods[todayKey] || todayHealth.mood || 'calm';
  const [moodTapped, setMoodTapped] = useState<boolean>(false);
  const [moodPopKey, setMoodPopKey] = useState<string>('');

  // Spotify Playlist Embeds (validated to open.spotify.com only)
  const [spotifyItems, setSpotifyItems] = useState<SavedSpotifyItem[]>(() => {
    try {
      const raw = localStorage.getItem(SPOTIFY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_SPOTIFY_ITEMS;
  });
  const [activeSpotifyId, setActiveSpotifyId] = useState<string>(() => spotifyItems[0]?.id || '');
  const [spotifyUrlInput, setSpotifyUrlInput] = useState('');
  const [spotifyNameInput, setSpotifyNameInput] = useState('');
  const [spotifyError, setSpotifyError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(SPOTIFY_STORAGE_KEY, JSON.stringify(spotifyItems));
    } catch {
      // ignore
    }
  }, [spotifyItems]);

  const activeSpotify = spotifyItems.find((s) => s.id === activeSpotifyId) || spotifyItems[0] || null;

  const handleAddSpotify = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseSpotifyUrl(spotifyUrlInput);
    if (!parsed) {
      setSpotifyError('Paste a valid https://open.spotify.com/playlist/... (or album/track) link.');
      return;
    }
    const newItem: SavedSpotifyItem = {
      id: `sp-${Date.now()}`,
      title: spotifyNameInput.trim() || `Spotify ${parsed.type}`,
      spotifyType: parsed.type,
      spotifyId: parsed.id,
    };
    setSpotifyItems((prev) => [newItem, ...prev]);
    setActiveSpotifyId(newItem.id);
    setSpotifyUrlInput('');
    setSpotifyNameInput('');
    setSpotifyError('');
    playChime('clay', data.settings.soundEnabled);
    showToast(`Added "${newItem.title}" to Journal`);
  };

  // Three good things state
  const [gratitudeDate, setGratitudeDate] = useState<string>(todayKey);
  const [gratitudeDraft, setGratitudeDraft] = useState<string[]>(['', '', '']);
  const [gratitudeDirty, setGratitudeDirty] = useState(false);

  useEffect(() => {
    const existing = data.gratitudeByDate[gratitudeDate];
    setGratitudeDraft([existing?.[0] || '', existing?.[1] || '', existing?.[2] || '']);
    setGratitudeDirty(false);
  }, [gratitudeDate, data.gratitudeByDate]);

  // Gratitude streak (counts real logged consecutive days from today, with warm baseline if only 1 sample day exists)
  const gratitudeStreak = useMemo(() => {
    let realStreak = 0;
    for (let i = 0; i < 365; i++) {
      const k = addDays(todayKey, -i);
      const items = data.gratitudeByDate[k];
      if (items && items.some((x) => x.trim().length > 0)) {
        realStreak++;
      } else if (i === 0) {
        continue;
      } else {
        break;
      }
    }
    return realStreak;
  }, [data.gratitudeByDate, todayKey]);

  const handleSelectTodayMood = (mood: MoodType) => {
    updateHealthLog(todayKey, { mood });
    setYearMood(todayKey, mood);
    setMoodTapped(true);
    setMoodPopKey(`${mood}-${Date.now()}`);
    playChime(MOOD_BANNER_THEMES[mood].sound, data.settings.soundEnabled);
    showToast(`Feeling ${MOOD_BY_KEY[mood].label.toLowerCase()} today`);
  };

  const handleSaveGratitude = () => {
    const cleaned = gratitudeDraft.map((s) => s.trim());
    setGratitude(gratitudeDate, cleaned);
    setGratitudeDirty(false);
    playChime('add', data.settings.soundEnabled);
    showToast('Kept your three good things');
  };

  // Mood last 30 days series
  const [hoveredMoodIdx, setHoveredMoodIdx] = useState<number | null>(null);

  const mood30Days = useMemo(() => {
    const points: { dateKey: string; label: string; mood: MoodType; score: number }[] = [];
    for (let i = 29; i >= 0; i--) {
      const dk = addDays(todayKey, -i);
      const real = data.yearMoods[dk];
      const mood: MoodType = real || 'steady';
      const meta = real ? (MOOD_BY_KEY[real] || MOOD_BY_KEY.steady) : { ...MOOD_BY_KEY.steady, score: 0 };
      points.push({
        dateKey: dk,
        label: i === 0 ? 'Today' : shortDayMonth(dk),
        mood,
        score: meta.score,
      });
    }
    const avg = points.reduce((s, p) => s + p.score, 0) / Math.max(1, points.length);
    const goodDays = points.filter((p) => p.score >= 4).length;
    return { points, avg: avg.toFixed(1), goodDays };
  }, [data.yearMoods, todayKey]);

  // SVG chart geometry for Mood, last 30 days
  const chartW = 640;
  const chartH = 195;
  const padL = 16;
  const padR = 16;
  const padT = 18;
  const padB = 34;

  const chartCoords = useMemo(() => {
    const innerW = chartW - padL - padR;
    const innerH = chartH - padT - padB;
    return mood30Days.points.map((p, idx) => {
      const x = padL + (idx / 29) * innerW;
      const y = padT + ((5 - p.score) / 4) * innerH;
      return { ...p, x, y };
    });
  }, [mood30Days.points]);

  const smoothLineD = useMemo(() => buildSmoothPath(chartCoords), [chartCoords]);
  const smoothAreaD = useMemo(() => {
    if (chartCoords.length === 0) return '';
    const last = chartCoords[chartCoords.length - 1];
    const first = chartCoords[0];
    return `${smoothLineD} L ${last.x.toFixed(1)} ${(chartH - padB).toFixed(1)} L ${first.x.toFixed(1)} ${(chartH - padB).toFixed(1)} Z`;
  }, [smoothLineD, chartCoords]);

  // Entries state & search/tag filtering
  const [search, setSearch] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [promptIndex, setPromptIndex] = useState(0);
  const [formTitle, setFormTitle] = useState('');
  const [formMood, setFormMood] = useState<MoodType>('calm');
  const [formBody, setFormBody] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formFontId, setFormFontId] = useState('sans');
  const [formImage, setFormImage] = useState('');
  const [formStickers, setFormStickers] = useState<string[]>([]);
  const [formFontSize, setFormFontSize] = useState(14);
  const [formTextColor, setFormTextColor] = useState('');
  const [formPaper, setFormPaper] = useState<'plain' | 'lined' | 'grid' | 'warm'>('plain');
  const [favPrompts, setFavPrompts] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAV_PROMPTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [customPrompts, setCustomPrompts] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_PROMPTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [promptFilter, setPromptFilter] = useState<'all' | 'fav' | 'custom'>('all');
  const [newPromptText, setNewPromptText] = useState('');
  const [showAddPrompt, setShowAddPrompt] = useState(false);

  // Doodle canvas state
  const [showDoodlePad, setShowDoodlePad] = useState(false);
  const [doodleColor, setDoodleColor] = useState('#18181b');
  const [doodleSize, setDoodleSize] = useState(3);
  const doodleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const [diaryExtras, setDiaryExtras] = useState<Record<string, DiaryExtra>>(() => {
    try {
      const raw = localStorage.getItem(DIARY_EXTRAS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Automatically tell the floating Human Avatar to look away while writing privately in Journal!
  useEffect(() => {
    setLookingAway(composerOpen);
    return () => setLookingAway(false);
  }, [composerOpen, setLookingAway]);

  useEffect(() => {
    try {
      localStorage.setItem(DIARY_EXTRAS_KEY, JSON.stringify(diaryExtras));
    } catch {
      // ignore quota errors
    }
  }, [diaryExtras]);

  useEffect(() => {
    try {
      localStorage.setItem(FAV_PROMPTS_KEY, JSON.stringify(favPrompts));
    } catch {
      // ignore
    }
  }, [favPrompts]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_PROMPTS_KEY, JSON.stringify(customPrompts));
    } catch {
      // ignore
    }
  }, [customPrompts]);

  const activePromptPool = useMemo(() => {
    if (promptFilter === 'fav') return favPrompts.length > 0 ? favPrompts : PROMPTS;
    if (promptFilter === 'custom') return customPrompts.length > 0 ? customPrompts : PROMPTS;
    return [...customPrompts, ...PROMPTS];
  }, [promptFilter, favPrompts, customPrompts]);

  const currentPromptText = activePromptPool[promptIndex % Math.max(1, activePromptPool.length)] || PROMPTS[0];

  const getDoodlePoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = doodleCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleDoodleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = doodleCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    drawingRef.current = true;
    const { x, y } = getDoodlePoint(e);
    ctx.strokeStyle = doodleColor;
    ctx.lineWidth = doodleSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleDoodleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = doodleCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getDoodlePoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleDoodleUp = () => {
    drawingRef.current = false;
  };

  const clearDoodleCanvas = () => {
    const canvas = doodleCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const attachDoodleToEntry = () => {
    const canvas = doodleCanvasRef.current;
    if (!canvas) return;
    setFormImage(canvas.toDataURL('image/png'));
    setShowDoodlePad(false);
    showToast('Attached drawing to entry');
  };

  useEffect(() => {
    if (showDoodlePad) {
      const canvas = doodleCanvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.fillStyle = '#fffdf8';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    }
  }, [showDoodlePad]);

  const handleDiaryImageUpload = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please choose a valid image file (PNG, JPG, WebP)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image must be under 5MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setFormImage(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const suggestedMood = useMemo(() => {
    const combined = `${formTitle} ${formBody}`;
    if (combined.trim().length < 6) return null;
    return detectMoodFromText(combined);
  }, [formTitle, formBody]);

  const allTags = useMemo(() => {
    const set = new Set<string>(DEFAULT_FILTER_TAGS);
    data.journalEntries.forEach((e) => e.tags.forEach((t) => set.add(t.toLowerCase())));
    return Array.from(set).slice(0, 10);
  }, [data.journalEntries]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase().replace(/^#/, '');
    return [...data.journalEntries]
      .filter((entry) => {
        const matchesTag = activeTag ? entry.tags.map((t) => t.toLowerCase()).includes(activeTag) : true;
        if (!matchesTag) return false;
        if (!q) return true;
        return (
          entry.title.toLowerCase().includes(q) ||
          entry.body.toLowerCase().includes(q) ||
          entry.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.journalEntries, search, activeTag]);

  const openNewEntry = () => {
    setEditingEntry(null);
    setFormTitle('');
    setFormMood(currentMood);
    setFormBody('');
    setFormTags('');
    setFormFontId('sans');
    setFormImage('');
    setFormStickers([]);
    setFormFontSize(14);
    setFormTextColor('');
    setFormPaper('plain');
    setShowDoodlePad(false);
    setComposerOpen(true);
  };

  const openEditEntry = (entry: JournalEntry) => {
    setEditingEntry(entry);
    setFormTitle(entry.title);
    setFormMood(entry.mood);
    setFormBody(entry.body);
    setFormTags(entry.tags.join(', '));
    const extra = diaryExtras[entry.id] || diaryExtras[`${entry.date}-${entry.title || 'entry'}`];
    setFormFontId(extra?.fontId || 'sans');
    setFormImage(extra?.imageDataUrl || '');
    setFormStickers(extra?.stickers || []);
    setFormFontSize(extra?.fontSizePx || 14);
    setFormTextColor(extra?.textColor || '');
    setFormPaper(extra?.paperTexture || 'plain');
    setShowDoodlePad(false);
    setComposerOpen(true);
  };

  const handleSaveEntry = (e: FormEvent) => {
    e.preventDefault();
    if (!formBody.trim()) return;
    const tags = formTags
      .split(',')
      .map((s) => s.trim().toLowerCase().replace(/^#/, ''))
      .filter(Boolean)
      .slice(0, 6);
    const savedExtra: DiaryExtra = {
      fontId: formFontId,
      imageDataUrl: formImage,
      stickers: formStickers,
      fontSizePx: formFontSize,
      textColor: formTextColor || undefined,
      paperTexture: formPaper,
    };

    if (editingEntry) {
      updateJournalEntry(editingEntry.id, {
        title: formTitle.trim() || 'Quiet reflection',
        mood: formMood,
        body: formBody.trim(),
        tags,
      });
      setDiaryExtras((prev) => ({
        ...prev,
        [editingEntry.id]: savedExtra,
      }));
      showToast('Updated journal entry');
    } else {
      const nextKey = `${todayKey}-${formTitle.trim() || 'entry'}`;
      addJournalEntry({
        title: formTitle.trim() || 'Quiet reflection',
        date: todayKey,
        mood: formMood,
        prompt: currentPromptText,
        body: formBody.trim(),
        tags,
      });
      setDiaryExtras((prev) => ({
        ...prev,
        [nextKey]: savedExtra,
      }));
      showToast('Saved note to future you');
    }
    setComposerOpen(false);
    setEditingEntry(null);
  };

  // Year in pixels state
  const currentYear = Number(todayKey.slice(0, 4)) || new Date().getFullYear();
  const [hoveredPixel, setHoveredPixel] = useState<{ dateKey: string; mood: MoodType | null } | null>(null);
  const [selectedPixelDate, setSelectedPixelDate] = useState<string | null>(null);

  const yearPixelsData = useMemo(() => {
    const counts: Record<MoodType, number> = {
      low: 0,
      tired: 0,
      steady: 0,
      calm: 0,
      radiant: 0,
    };
    let loggedCount = 0;

    const rows = MONTH_SHORT.map((monthName, mIdx) => {
      const monthNum = mIdx + 1;
      const daysInMonth = new Date(currentYear, monthNum, 0).getDate();
      const cells = Array.from({ length: 31 }, (_, dIdx) => {
        const day = dIdx + 1;
        if (day > daysInMonth) return { valid: false, dateKey: '', mood: null as MoodType | null, isFuture: false, isToday: false };
        const dateKey = dateKeyFromYMD(currentYear, monthNum, day);
        const isFuture = dateKey > todayKey;
        const isToday = dateKey === todayKey;
        let mood: MoodType | null = null;
        if (!isFuture) {
          mood = Object.prototype.hasOwnProperty.call(data.yearMoods, dateKey)
            ? data.yearMoods[dateKey]
            : isToday
              ? null
              : seededYearMood(dateKey);
          if (mood) {
            counts[mood] += 1;
            loggedCount += 1;
          }
        }
        return { valid: true, dateKey, mood, isFuture, isToday };
      });
      return { monthName, cells };
    });

    return { rows, counts, loggedCount };
  }, [currentYear, data.yearMoods, todayKey]);

  // Focus garden state (7-day Mon..Sun counts stored in localStorage)
  const [gardenCounts, setGardenCounts] = useState<number[]>(() => {
    if (typeof window === 'undefined') return [0, 0, 0, 0, 0, 0, 0];
    try {
      const raw = localStorage.getItem(GARDEN_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === 7) return parsed.map((n) => Math.max(0, Number(n) || 0));
      }
    } catch {
      // ignore
    }
    return [3, 0, 0, 0, 0, 0, 0];
  });

  useEffect(() => {
    try {
      localStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(gardenCounts));
    } catch {
      // ignore
    }
  }, [gardenCounts]);

  const todayWeekIdx = useMemo(() => {
    const [y, m, d] = todayKey.split('-').map(Number);
    const jsDay = new Date(y, m - 1, d).getDay(); // 0=Sun..6=Sat
    return (jsDay + 6) % 7; // 0=Mon..6=Sun
  }, [todayKey]);

  const totalWeekFlowers = gardenCounts.reduce((s, c) => s + c, 0);

  const handlePlantSeed = () => {
    setGardenCounts((prev) => {
      const next = [...prev];
      next[todayWeekIdx] = Math.min(8, next[todayWeekIdx] + 1);
      return next;
    });
    playChime('seed', data.settings.soundEnabled);
    showToast(`Planted a flower for today (${DAY_SHORT[todayWeekIdx]})`);
  };

  const todayMoodMeta = MOOD_BY_KEY[currentMood];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* ================================================================= */}
      {/* HEADER: Notes to future you + purple pencil buddy                 */}
      {/* ================================================================= */}
      <header className="pt-1">
        <div className="flex items-center gap-3 flex-wrap">
          <h1
            className="text-[36px] sm:text-[44px] font-light tracking-[-0.03em] leading-[1.06]"
            style={{ color: theme.textPrimary }}
          >
            Notes to future you
          </h1>
          <InteractiveBuddy messages={['Dear future you', 'Breathe deep', 'Small wins!', 'Write freely']}>
            <JournalPencilBuddy className="w-12 h-12 sm:w-[54px] sm:h-[54px] -mt-1 shrink-0" />
          </InteractiveBuddy>
        </div>
        <p className="text-[13.5px] sm:text-[14px] mt-1.5" style={{ color: theme.textSecondary }}>
          How you feel, three good things, and a few lines to read back one day.
        </p>
      </header>

      {/* ================================================================= */}
      {/* ROW 1: Mood-shifting clay banner + Gratitude ocean matte tile     */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* How does today feel? dynamic mood-morphing matte clay card */}
        <section
          className="lg:col-span-8 clay-tile p-5 sm:p-6 flex flex-col justify-between overflow-hidden text-white"
          style={{
            background: MOOD_BANNER_THEMES[currentMood].bg,
            transition: 'background 520ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Subtle inner glossy glow */}
          <div
            className="pointer-events-none absolute -top-12 -left-10 w-64 h-44 rounded-full opacity-25"
            style={{ background: 'radial-gradient(circle, #ffffff 0%, transparent 70%)' }}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 relative z-10 mb-5">
            <div>
              <h2 className="text-[16px] sm:text-[17px] font-normal tracking-[-0.01em] text-white/95">
                How does today feel?
              </h2>
              <p className="text-[12px] text-white/80 mt-0.5">
                {MOOD_BANNER_THEMES[currentMood].note}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-white/22 backdrop-blur-sm text-white/95 clay-pill">
              {moodTapped ? `Feeling ${todayMoodMeta.label}` : 'Tap one'}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2 sm:gap-3 relative z-10">
            {MOOD_LIST.map((m) => {
              const selected = currentMood === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => handleSelectTodayMood(m.key)}
                  aria-label={`Set mood to ${m.label}`}
                  className={`rounded-[22px] py-4 sm:py-5 px-1 sm:px-2 flex flex-col items-center justify-center gap-2.5 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 active:scale-95 ${
                    selected
                      ? 'bg-white/30 ring-2 ring-white shadow-lg'
                      : 'bg-white/14 hover:bg-white/22'
                  }`}
                >
                  <div key={selected ? moodPopKey : m.key} className={selected && moodTapped ? 'animate-buddy-pop' : ''}>
                    <MoodFaceIcon
                      mood={m.key}
                      className={`w-10 h-10 sm:w-12 sm:h-12 transition-transform ${selected ? 'scale-110' : ''}`}
                    />
                  </div>
                  <span className="text-[12px] sm:text-[13px] font-medium text-white/95">
                    {m.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Gratitude ocean streak matte clay tile */}
        <section
          className="lg:col-span-4 clay-tile clay-matte-blue p-5 sm:p-6 flex flex-col justify-between overflow-hidden text-white min-h-[205px]"
        >
          {/* Curved ocean horizon highlight */}
          <svg
            viewBox="0 0 320 140"
            className="pointer-events-none absolute inset-x-0 top-10 w-full h-[140px] opacity-25"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M 0 35 Q 90 10 190 35 T 320 28 L 320 140 L 0 140 Z" fill="#ffffff" opacity="0.28" />
            <path d="M 0 70 Q 110 42 220 72 T 320 64 L 320 140 L 0 140 Z" fill="#073499" opacity="0.35" />
          </svg>

          <div className="flex items-start justify-between relative z-10">
            <h2 className="text-[15.5px] font-normal flex items-center gap-1.5 text-white/95">
              <Flame className="w-4 h-4 text-white/85" />
              Gratitude
            </h2>
            <PaperSailboat className="w-16 h-14 -mt-2 -mr-1" />
          </div>

          <div className="relative z-10 mt-6">
            <div className="flex items-end gap-2.5">
              <DotMatrix value={gratitudeStreak} dotSize={4.2} gap={2.1} color="#ffffff" />
              <div className="leading-[1.15] pb-1 text-[13px] font-normal text-white/90">
                <div>days</div>
                <div>in a row</div>
              </div>
            </div>
            <p className="text-[12.5px] text-white/85 mt-3">Three good things a day</p>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* ROW 2: Three good things notebook + Mood, last 30 days            */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Three good things */}
        <section className="lg:col-span-5 grolan-card p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[17.5px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
                <Heart className="w-4 h-4 text-rose-500 stroke-[1.9]" />
                Three good things
              </h2>
              <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
                A small daily habit that adds up
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setGratitudeDate(addDays(gratitudeDate, -1))}
                aria-label="Previous day"
                className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-colors"
                style={{
                  background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#ffffff',
                  border: `1px solid ${theme.subtleBorder}`,
                  color: theme.textSecondary,
                }}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setGratitudeDate(todayKey)}
                className="px-3 h-7 rounded-full text-[11.5px] font-medium cursor-pointer transition-colors"
                style={{
                  background:
                    gratitudeDate === todayKey
                      ? theme.isDark
                        ? 'rgba(255,255,255,0.16)'
                        : '#eef1f6'
                      : theme.isDark
                        ? 'rgba(255,255,255,0.08)'
                        : '#ffffff',
                  border: `1px solid ${theme.subtleBorder}`,
                  color: theme.textPrimary,
                }}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = addDays(gratitudeDate, 1);
                  if (next <= todayKey) setGratitudeDate(next);
                }}
                disabled={gratitudeDate >= todayKey}
                aria-label="Next day"
                className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-default"
                style={{
                  background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#ffffff',
                  border: `1px solid ${theme.subtleBorder}`,
                  color: theme.textSecondary,
                }}
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Lined notebook sheet */}
          <div
            className="rounded-[20px] flex-1 overflow-hidden border relative"
            style={{
              background: theme.isDark ? 'rgba(255,255,255,0.04)' : '#fcfcfd',
              borderColor: theme.isDark ? 'rgba(255,255,255,0.1)' : '#e6e9f0',
            }}
          >
            {/* Vertical pink margin rule */}
            <div
              className="absolute top-0 bottom-0 left-[30px] w-px pointer-events-none"
              style={{ background: theme.isDark ? 'rgba(244,114,182,0.28)' : 'rgba(244,114,182,0.42)' }}
            />

            <div className="pl-[46px] pr-5 pt-5 pb-3 border-b" style={{ borderColor: theme.isDark ? 'rgba(255,255,255,0.08)' : '#edf0f5' }}>
              <div className="text-[22px] font-normal leading-tight" style={{ color: theme.textPrimary }}>
                {gratitudeDate === todayKey ? 'Today' : shortDayMonth(gratitudeDate)}
              </div>
              <div className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
                {longWeekdayDate(gratitudeDate)}
              </div>
            </div>

            {(['Something that made you smile...', "Someone you're glad for...", 'A small win...'] as const).map(
              (placeholder, idx) => (
                <div
                  key={idx}
                  className="flex items-center pl-[46px] pr-4 border-b h-[48px]"
                  style={{ borderColor: theme.isDark ? 'rgba(255,255,255,0.08)' : '#edf0f5' }}
                >
                  <span className="text-[17px] font-normal text-[#d9534f] w-7 shrink-0 tabular-nums">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={gratitudeDraft[idx] || ''}
                    onChange={(e) => {
                      const next = [...gratitudeDraft];
                      next[idx] = e.target.value;
                      setGratitudeDraft(next);
                      setGratitudeDirty(true);
                    }}
                    placeholder={placeholder}
                    className="flex-1 bg-transparent text-[13.5px] focus:outline-none min-w-0"
                    style={{ color: theme.textPrimary }}
                  />
                </div>
              )
            )}

            <div className="pl-[46px] pr-4 py-3.5 flex justify-end">
              <button
                type="button"
                onClick={handleSaveGratitude}
                className="px-4 py-2 rounded-full text-[13px] font-medium text-white flex items-center gap-1.5 cursor-pointer transition-all hover:brightness-95 active:scale-95"
                style={{
                  background: gratitudeDirty ? '#e06454' : '#e69083',
                  boxShadow: gratitudeDirty ? '0 8px 18px -6px rgba(224,100,84,0.55)' : 'none',
                }}
              >
                <Heart className="w-3.5 h-3.5" />
                Keep these
              </button>
            </div>
          </div>
        </section>

        {/* Mood, last 30 days */}
        <section className="lg:col-span-7 grolan-card p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[17.5px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
                <TrendingUp className="w-4 h-4 text-sky-600" />
                Mood, last 30 days
              </h2>
              <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
                Hover the line. Tap a day to open it.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <div
                className="rounded-2xl px-4 py-2.5 min-w-[96px]"
                style={{
                  background: theme.isDark ? 'rgba(255,255,255,0.06)' : '#ffffff',
                  border: `1px solid ${theme.subtleBorder}`,
                }}
              >
                <div className="flex items-center gap-1.5 text-[11px]" style={{ color: theme.textMuted }}>
                  <span className="w-2 h-2 rounded-full bg-[#2196f3]" />
                  Average
                </div>
                <div className="text-[22px] font-normal tabular-nums leading-tight mt-0.5" style={{ color: theme.textPrimary }}>
                  {mood30Days.avg}
                </div>
              </div>
              <div
                className="rounded-2xl px-4 py-2.5 min-w-[96px]"
                style={{
                  background: theme.isDark ? 'rgba(255,255,255,0.06)' : '#ffffff',
                  border: `1px solid ${theme.subtleBorder}`,
                }}
              >
                <div className="flex items-center gap-1.5 text-[11px]" style={{ color: theme.textMuted }}>
                  <span className="w-2 h-2 rounded-full bg-[#1ca866]" />
                  Good days
                </div>
                <div className="text-[22px] font-normal tabular-nums leading-tight mt-0.5" style={{ color: theme.textPrimary }}>
                  {mood30Days.goodDays}
                </div>
              </div>
            </div>
          </div>

          <div className="relative flex-1 flex flex-col justify-end min-h-[210px]">
            {/* Hover tooltip */}
            {hoveredMoodIdx !== null && chartCoords[hoveredMoodIdx] && (
              <div
                className="pointer-events-none absolute -top-1 z-20 px-2.5 py-1 rounded-full text-[11.5px] font-medium shadow-md whitespace-nowrap"
                style={{
                  left: `${Math.min(82, Math.max(8, (chartCoords[hoveredMoodIdx].x / chartW) * 100))}%`,
                  transform: 'translateX(-50%)',
                  background: theme.isDark ? '#1e2438' : '#18181b',
                  color: '#ffffff',
                }}
              >
                {chartCoords[hoveredMoodIdx].label} · {MOOD_BY_KEY[chartCoords[hoveredMoodIdx].mood].label}
              </div>
            )}

            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-[210px] overflow-visible select-none"
              role="img"
              aria-label="Mood trend over the last 30 days"
            >
              <defs>
                <linearGradient id="mood-line-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="50%" stopColor="#4f74f8" />
                  <stop offset="82%" stopColor="#9c59f5" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
                <linearGradient id="mood-area-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#6387f7" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#6387f7" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Horizontal gridlines */}
              {[1, 2, 3, 4, 5].map((lvl) => {
                const y = padT + ((5 - lvl) / 4) * (chartH - padT - padB);
                return (
                  <line
                    key={lvl}
                    x1={padL}
                    x2={chartW - padR}
                    y1={y}
                    y2={y}
                    stroke={theme.isDark ? 'rgba(255,255,255,0.08)' : '#e8edf5'}
                    strokeWidth="1"
                  />
                );
              })}

              {/* Soft gradient area under curve */}
              <path d={smoothAreaD} fill="url(#mood-area-grad)" />

              {/* Smooth curve stroke */}
              <path
                d={smoothLineD}
                fill="none"
                stroke="url(#mood-line-grad)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Interactive dots */}
              {chartCoords.map((pt, idx) => {
                const meta = MOOD_BY_KEY[pt.mood];
                const isSelected = pt.dateKey === gratitudeDate;
                const isHovered = hoveredMoodIdx === idx;
                return (
                  <g
                    key={pt.dateKey}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredMoodIdx(idx)}
                    onMouseLeave={() => setHoveredMoodIdx(null)}
                    onClick={() => {
                      setGratitudeDate(pt.dateKey);
                      showToast(`Opened ${pt.label} in Three good things`);
                    }}
                  >
                    <circle cx={pt.x} cy={pt.y} r="10" fill="transparent" />
                    {(isSelected || isHovered) && (
                      <circle cx={pt.x} cy={pt.y} r="7" fill={meta.color} opacity="0.22" />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered || isSelected ? 4.8 : 3.7}
                      fill={meta.color}
                      stroke="#ffffff"
                      strokeWidth="1.6"
                    />
                  </g>
                );
              })}

              {/* X-axis tick labels */}
              {[0, 7, 14, 21, 29].map((idx) => {
                const pt = chartCoords[idx];
                if (!pt) return null;
                return (
                  <text
                    key={idx}
                    x={pt.x}
                    y={chartH - 8}
                    textAnchor={idx === 0 ? 'start' : idx === 29 ? 'end' : 'middle'}
                    fill={theme.textMuted}
                    fontSize="11"
                  >
                    {pt.label}
                  </text>
                );
              })}
            </svg>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* ROW 3: Entries (search, #tag chips, asymmetric colored-bar cards) */}
      {/* ================================================================= */}
      <section className="grolan-card p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
              <PenLine className="w-4 h-4 text-rose-500" />
              Entries
            </h2>
            <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
              {filteredEntries.length} {filteredEntries.length === 1 ? 'entry' : 'entries'} · search by word or #tag
            </p>
          </div>
          <button
            type="button"
            onClick={openNewEntry}
            className="px-4 py-2 rounded-full text-[13px] font-medium flex items-center gap-1.5 cursor-pointer transition-transform hover:scale-[1.02] active:scale-95 shrink-0"
            style={{
              background: theme.isDark ? '#ffe029' : '#16181c',
              color: theme.isDark ? '#16181c' : '#ffffff',
            }}
          >
            <PenLine className="w-3.5 h-3.5" />
            Write
          </button>
        </div>

        {/* Search input + #tag filter chips */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[210px] max-w-[300px]">
            <Search
              className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: theme.textMuted }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search entries or #tags"
              className="w-full rounded-full pl-9 pr-3.5 py-2 text-[12.5px] focus:outline-none"
              style={{
                background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#ffffff',
                border: `1px solid ${theme.subtleBorder}`,
                color: theme.textPrimary,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {allTags.map((tag) => {
              const active = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag(active ? null : tag)}
                  className="px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer transition-all"
                  style={{
                    background: active
                      ? theme.isDark
                        ? '#ffe029'
                        : '#16181c'
                      : theme.isDark
                        ? 'rgba(255,255,255,0.09)'
                        : '#edf2fb',
                    color: active
                      ? theme.isDark
                        ? '#16181c'
                        : '#ffffff'
                      : theme.isDark
                        ? theme.textSecondary
                        : '#475569',
                  }}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Entries cards grid (first spans 2 cols like Screenshot 2) */}
        {filteredEntries.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed py-10 text-center text-[13px]"
            style={{ borderColor: theme.subtleBorder, color: theme.textMuted }}
          >
            No entries match your filter yet. Tap <strong>Write</strong> to add a note to future you.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredEntries.map((entry, idx) => {
              const meta = MOOD_BY_KEY[entry.mood] || MOOD_BY_KEY.calm;
              const isHero = idx === 0 && filteredEntries.length !== 2;
              const extra = diaryExtras[entry.id] || diaryExtras[`${entry.date}-${entry.title || 'entry'}`];
              const fontObj = DIARY_FONTS.find((f) => f.id === extra?.fontId);
              const paperCss = getPaperStyle(extra?.paperTexture, theme.isDark);
              return (
                <article
                  key={entry.id}
                  onClick={() => openEditEntry(entry)}
                  className={`rounded-[18px] p-4 sm:p-5 flex gap-3.5 cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-sm group ${
                    isHero ? 'md:col-span-2' : ''
                  }`}
                  style={{
                    ...paperCss,
                    border: `1px solid ${theme.isDark ? 'rgba(255,255,255,0.08)' : '#eceff4'}`,
                  }}
                >
                  {/* Colored vertical left mood bar */}
                  <div
                    className="w-[4.5px] rounded-full shrink-0 self-stretch min-h-[54px]"
                    style={{ background: meta.barColor }}
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3
                          className="text-[16px] sm:text-[17px] font-normal leading-snug truncate"
                          style={{ color: theme.textPrimary }}
                        >
                          {entry.title}
                        </h3>
                        <span className="text-[11.5px] shrink-0 pt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
                          {shortDayMonth(entry.date)}
                        </span>
                      </div>
                      {extra?.imageDataUrl && (
                        <img
                          src={extra.imageDataUrl}
                          alt=""
                          className="w-full max-h-36 object-cover rounded-xl mt-2 border"
                          style={{ borderColor: theme.subtleBorder }}
                        />
                      )}
                      <p
                        className="text-[13px] leading-relaxed mt-1 line-clamp-2"
                        style={{
                          color: extra?.textColor || theme.textSecondary,
                          fontFamily: fontObj?.family,
                        }}
                      >
                        {entry.body}
                      </p>
                      {extra?.stickers && extra.stickers.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {extra.stickers.map((sid) => {
                            const st = DIARY_STICKERS.find((x) => x.id === sid);
                            if (!st) return null;
                            return (
                              <span
                                key={sid}
                                className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                                style={{ background: st.bg, color: st.color }}
                              >
                                {st.label}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                        <span className="font-medium" style={{ color: meta.barColor }}>
                          {meta.label}
                        </span>
                        {entry.tags.map((t) => (
                          <span key={t} style={{ color: theme.textMuted }}>
                            #{t}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          deleteJournalEntry(entry.id);
                          showToast('Deleted journal entry');
                        }}
                        aria-label="Delete entry"
                        className="p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        style={{ color: theme.textMuted }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ================================================================= */}
      {/* ROW 4: {Year} in pixels (12 x 31 mood mosaic)                     */}
      {/* ================================================================= */}
      <section className="grolan-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
              <Calendar className="w-4 h-4 text-indigo-500" />
              {currentYear} in pixels
            </h2>
            <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
              {yearPixelsData.loggedCount} days logged · one square a day, coloured by mood
            </p>
          </div>
          {hoveredPixel && (
            <span
              className="px-3 py-1 rounded-full text-[11.5px] font-medium tabular-nums"
              style={{
                background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#f1f4f9',
                color: theme.textPrimary,
              }}
            >
              {shortDayMonth(hoveredPixel.dateKey)} · {hoveredPixel.mood ? MOOD_BY_KEY[hoveredPixel.mood].label : 'Not logged'}
            </span>
          )}
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="min-w-[680px] space-y-[5px]">
            {yearPixelsData.rows.map((row) => (
              <div key={row.monthName} className="flex items-center gap-[5px]">
                <span className="w-8 text-[11.5px] shrink-0" style={{ color: theme.textMuted }}>
                  {row.monthName}
                </span>
                <div className="flex-1 grid gap-[4px]" style={{ gridTemplateColumns: 'repeat(31, minmax(0, 1fr))' }}>
                  {row.cells.map((cell, cIdx) => {
                    if (!cell.valid) return <div key={cIdx} className="aspect-square" />;
                    const meta = cell.mood ? MOOD_BY_KEY[cell.mood] : null;
                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        disabled={cell.isFuture}
                        onMouseEnter={() => setHoveredPixel({ dateKey: cell.dateKey, mood: cell.mood })}
                        onMouseLeave={() => setHoveredPixel(null)}
                        onClick={() => setSelectedPixelDate(selectedPixelDate === cell.dateKey ? null : cell.dateKey)}
                        aria-label={`${cell.dateKey}: ${meta ? meta.label : 'Unlogged'}`}
                        className={`aspect-square rounded-[5px] transition-transform ${
                          cell.isFuture ? 'cursor-default border border-dashed' : 'cursor-pointer hover:scale-110'
                        } ${cell.isToday ? 'ring-2 ring-[#18181b] dark:ring-white ring-offset-1' : ''}`}
                        style={{
                          background: cell.isFuture
                            ? 'transparent'
                            : meta
                              ? meta.color
                              : theme.isDark
                                ? 'rgba(255,255,255,0.12)'
                                : '#e3e5e8',
                          borderColor: cell.isFuture
                            ? theme.isDark
                              ? 'rgba(255,255,255,0.12)'
                              : '#e2e6ee'
                            : undefined,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Summary legend + inline quick mood picker on square click */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4 text-[12px] tabular-nums">
            {MOOD_LIST.map((m) => (
              <div key={m.key} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: m.color }} />
                <span style={{ color: theme.textMuted }}>{m.label}</span>
                <span className="font-medium" style={{ color: theme.textPrimary }}>
                  {yearPixelsData.counts[m.key]}
                </span>
              </div>
            ))}
          </div>

          <AnimatePresence>
            {selectedPixelDate && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className="flex flex-wrap items-center gap-1.5 rounded-full px-3 py-1.5 border"
                style={{
                  background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#ffffff',
                  borderColor: theme.subtleBorder,
                }}
              >
                <span className="text-[11.5px] font-medium mr-1" style={{ color: theme.textSecondary }}>
                  {shortDayMonth(selectedPixelDate)}:
                </span>
                {MOOD_LIST.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => {
                      setYearMood(selectedPixelDate, m.key);
                      setSelectedPixelDate(null);
                      showToast(`Logged ${m.label} for ${shortDayMonth(selectedPixelDate)}`);
                    }}
                    className="w-5 h-5 rounded-md cursor-pointer transition-transform hover:scale-110"
                    style={{ background: m.color }}
                    title={m.label}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setYearMood(selectedPixelDate, null);
                    setSelectedPixelDate(null);
                  }}
                  className="text-[11px] px-1.5 cursor-pointer"
                  style={{ color: theme.textMuted }}
                >
                  Clear
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* ================================================================= */}
      {/* ROW 5: Focus garden (rolling hills, soil planter, swaying blooms) */}
      {/* ================================================================= */}
      <section className="grolan-card p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-[18px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
            <Sprout className="w-4 h-4 text-emerald-600" />
            Focus garden
          </h2>
          <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
            Each focus session plants a flower · {totalWeekFlowers} this week
          </p>
        </div>

        {/* Illustrated meadow & soil planter bed */}
        <div className="rounded-[20px] overflow-hidden relative select-none" style={{ height: '286px' }}>
          <svg viewBox="0 0 880 286" className="w-full h-full block" preserveAspectRatio="xMidYMax slice">
            <defs>
              <linearGradient id="garden-sky" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#d8f0fa" />
                <stop offset="100%" stopColor="#e8f5ee" />
              </linearGradient>
            </defs>
            {/* Sky */}
            <rect width="880" height="286" fill="url(#garden-sky)" />
            {/* Far soft sage hill */}
            <path d="M 0 112 Q 200 72 440 108 T 880 78 L 880 286 L 0 286 Z" fill="#bcd9bc" />
            {/* Mid lush lawn */}
            <rect x="0" y="168" width="880" height="118" fill="#89bd89" />
            {/* Planter soil bed top lip */}
            <rect x="26" y="204" width="828" height="22" rx="11" fill="#a87654" />
            {/* Planter soil bed front face */}
            <rect x="26" y="216" width="828" height="46" rx="18" fill="#9a6b4b" />
            {/* Subtle top highlight on soil lip */}
            <line x1="40" y1="209" x2="840" y2="209" stroke="#ba8866" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />

            {/* Planted flowers across Mon..Sun */}
            {DAY_SHORT.map((day, dIdx) => {
              const colX = 88 + dIdx * 116;
              const count = gardenCounts[dIdx] || 0;
              return (
                <g key={day}>
                  {Array.from({ length: count }).map((_, fIdx) => {
                    const spread = (fIdx - (count - 1) / 2) * 20;
                    const fx = colX + spread;
                    const stemH = 74 + ((fIdx * 29 + dIdx * 13) % 52);
                    const topY = 208 - stemH;
                    const palette = FLOWER_PALETTES[(dIdx * 2 + fIdx) % FLOWER_PALETTES.length];
                    const sway = fIdx % 2 === 0 ? -4 : 5;
                    return (
                      <g
                        key={fIdx}
                        className="animate-bob"
                        style={{
                          animationDuration: `${3.2 + (fIdx % 3) * 0.6}s`,
                          transformOrigin: `${fx}px 208px`,
                        }}
                      >
                        <path
                          d={`M ${fx} 208 Q ${fx + sway} ${208 - stemH * 0.55} ${fx} ${topY}`}
                          fill="none"
                          stroke="#3f8f4d"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        {/* Tiny stem leaf */}
                        <ellipse
                          cx={fx + (fIdx % 2 === 0 ? 7 : -7)}
                          cy={208 - stemH * 0.35}
                          rx="6.5"
                          ry="3"
                          fill="#4ea45c"
                          transform={`rotate(${fIdx % 2 === 0 ? -28 : 28} ${fx + (fIdx % 2 === 0 ? 7 : -7)} ${208 - stemH * 0.35})`}
                        />
                        {/* 5-petal blossom */}
                        <g transform={`translate(${fx}, ${topY})`}>
                          {[0, 72, 144, 216, 288].map((deg) => (
                            <circle
                              key={deg}
                              cx={Math.cos((deg * Math.PI) / 180) * 11}
                              cy={Math.sin((deg * Math.PI) / 180) * 11}
                              r="8.5"
                              fill={palette.petal}
                            />
                          ))}
                          <circle cx="0" cy="0" r="6.5" fill={palette.center} />
                          <circle cx="0" cy="0" r="3" fill="#ffffff" opacity="0.35" />
                        </g>
                      </g>
                    );
                  })}

                  {/* Weekday label on the soil bed */}
                  <text
                    x={colX}
                    y="244"
                    textAnchor="middle"
                    fill="#fff7ef"
                    fontSize="16"
                    fontWeight="500"
                    opacity={dIdx === todayWeekIdx ? '1' : '0.9'}
                  >
                    {day}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Bottom row: 7 read-only day count badges + Plant a seed (today only) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
          <div className="flex items-center gap-2" aria-label="Flowers planted each day this week">
            {gardenCounts.map((count, i) => {
              const highlighted = count > 0 || i === todayWeekIdx;
              return (
                <div
                  key={DAY_SHORT[i]}
                  title={`${DAY_SHORT[i]}: ${count} flower${count === 1 ? '' : 's'}`}
                  className="w-8 h-8 rounded-full text-[12px] font-medium flex items-center justify-center tabular-nums select-none"
                  style={{
                    background: count > 0
                      ? '#15805d'
                      : highlighted
                        ? theme.isDark
                          ? 'rgba(255,255,255,0.14)'
                          : '#e6f4ee'
                        : theme.isDark
                          ? 'rgba(255,255,255,0.06)'
                          : '#ffffff',
                    color: count > 0 ? '#ffffff' : theme.textSecondary,
                    border: count > 0 ? 'none' : `1px solid ${theme.subtleBorder}`,
                  }}
                >
                  {count}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handlePlantSeed}
            className="px-5 py-2.5 rounded-full text-[13px] font-medium text-white flex items-center gap-2 cursor-pointer transition-all hover:brightness-105 active:scale-95 clay-pill"
            style={{
              background: '#167d5b',
            }}
          >
            <Sprout className="w-4 h-4" />
            Plant a seed ({DAY_SHORT[todayWeekIdx]})
          </button>
        </div>
      </section>

      {/* ================================================================= */}
      {/* ROW 6: Spotify Playlist Embed (Notion-style validated embed)      */}
      {/* ================================================================= */}
      <section className="grolan-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
              <Music className="w-4.5 h-4.5 text-[#1db954]" />
              Journal soundtrack
            </h2>
            <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
              Embed any Spotify playlist, album, or track to listen while you reflect.
            </p>
          </div>
          {spotifyItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {spotifyItems.map((sp) => {
                const active = activeSpotify?.id === sp.id;
                return (
                  <div key={sp.id} className="flex items-center">
                    <button
                      type="button"
                      onClick={() => setActiveSpotifyId(sp.id)}
                      className="px-3 py-1 rounded-full text-[12px] font-medium cursor-pointer transition-all"
                      style={{
                        background: active ? '#1db954' : theme.subtleBg,
                        color: active ? '#ffffff' : theme.textPrimary,
                      }}
                    >
                      {sp.title}
                    </button>
                    {spotifyItems.length > 1 && active && (
                      <button
                        type="button"
                        onClick={() => {
                          setSpotifyItems((prev) => prev.filter((item) => item.id !== sp.id));
                          showToast(`Removed "${sp.title}"`);
                        }}
                        aria-label={`Remove ${sp.title}`}
                        className="ml-1 p-1 rounded-full cursor-pointer"
                        style={{ color: theme.textMuted }}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {activeSpotify && (
          <div className="rounded-2xl overflow-hidden bg-black/5">
            <iframe
              key={`${activeSpotify.spotifyType}-${activeSpotify.spotifyId}`}
              title={`Spotify ${activeSpotify.title}`}
              src={`https://open.spotify.com/embed/${activeSpotify.spotifyType}/${activeSpotify.spotifyId}?utm_source=generator`}
              width="100%"
              height="152"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="border-0 block"
            />
          </div>
        )}

        <form onSubmit={handleAddSpotify} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={spotifyNameInput}
            onChange={(e) => setSpotifyNameInput(e.target.value)}
            placeholder="Label (e.g. Rainy Study)"
            className="w-40 sm:w-44 rounded-full px-3.5 py-2 text-[12.5px] border outline-none"
            style={{
              background: theme.inputBg,
              borderColor: theme.subtleBorder,
              color: theme.textPrimary,
            }}
          />
          <input
            type="url"
            value={spotifyUrlInput}
            onChange={(e) => {
              setSpotifyUrlInput(e.target.value);
              if (spotifyError) setSpotifyError('');
            }}
            placeholder="Paste https://open.spotify.com/playlist/..."
            className="flex-1 min-w-[200px] rounded-full px-4 py-2 text-[12.5px] border outline-none"
            style={{
              background: theme.inputBg,
              borderColor: theme.subtleBorder,
              color: theme.textPrimary,
            }}
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-full text-[12.5px] font-medium flex items-center gap-1.5 cursor-pointer clay-pill"
            style={{ background: '#1db954', color: '#ffffff' }}
          >
            <Plus className="w-3.5 h-3.5" />
            Add playlist
          </button>
        </form>
        {spotifyError && <p className="text-[11.5px] text-rose-500">{spotifyError}</p>}
      </section>

      {/* ================================================================= */}
      {/* MODAL: Write / Edit Journal Entry                                 */}
      {/* ================================================================= */}
      <AnimatePresence>
        {composerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setComposerOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveEntry}
              className="w-full max-w-lg rounded-[26px] p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
              style={{
                background: theme.isDark ? '#1a2033' : '#ffffff',
                color: theme.textPrimary,
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11.5px]" style={{ color: theme.textMuted }}>
                    {formatReadableDate(editingEntry?.date || todayKey)}
                  </p>
                  <h3 className="text-[20px] font-normal mt-0.5">
                    {editingEntry ? 'Edit entry' : 'Write to future you'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  aria-label="Close"
                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                  style={{ background: theme.subtleBg, color: theme.textSecondary }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {!editingEntry && (
                <div
                  className="rounded-2xl px-3.5 py-2.5 space-y-2 text-[12.5px]"
                  style={{ background: theme.isDark ? 'rgba(255,255,255,0.06)' : '#f4f6fb', color: theme.textSecondary }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="italic flex-1">“{currentPromptText}”</span>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setFavPrompts((prev) =>
                            prev.includes(currentPromptText)
                              ? prev.filter((p) => p !== currentPromptText)
                              : [...prev, currentPromptText]
                          )
                        }
                        className="p-1.5 rounded-full cursor-pointer"
                        style={{ color: favPrompts.includes(currentPromptText) ? '#f59e0b' : theme.textMuted }}
                        title="Favorite prompt"
                      >
                        <Star
                          className="w-3.5 h-3.5"
                          fill={favPrompts.includes(currentPromptText) ? '#f59e0b' : 'none'}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPromptIndex((i) => (i + 1) % activePromptPool.length)}
                        className="p-1.5 rounded-full cursor-pointer"
                        style={{ color: theme.textPrimary }}
                        title="Shuffle prompt"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                    <div className="flex items-center gap-1">
                      {(
                        [
                          { id: 'all', label: `All (${customPrompts.length + PROMPTS.length})` },
                          { id: 'fav', label: `Saved (${favPrompts.length})` },
                          { id: 'custom', label: `Mine (${customPrompts.length})` },
                        ] as const
                      ).map((pf) => (
                        <button
                          key={pf.id}
                          type="button"
                          onClick={() => {
                            setPromptFilter(pf.id);
                            setPromptIndex(0);
                          }}
                          className="px-2 py-0.5 rounded-full cursor-pointer font-medium"
                          style={{
                            background: promptFilter === pf.id ? '#18181b' : 'transparent',
                            color: promptFilter === pf.id ? '#ffffff' : theme.textMuted,
                          }}
                        >
                          {pf.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddPrompt((v) => !v)}
                      className="inline-flex items-center gap-0.5 font-medium cursor-pointer hover:underline"
                      style={{ color: theme.textPrimary }}
                    >
                      <Plus className="w-3 h-3" /> Custom prompt
                    </button>
                  </div>
                  {showAddPrompt && (
                    <div className="flex items-center gap-1.5 pt-1">
                      <input
                        type="text"
                        value={newPromptText}
                        onChange={(e) => setNewPromptText(e.target.value)}
                        placeholder="Write your own reflection prompt..."
                        className="sunny-input flex-1 rounded-full px-3 py-1 text-[12px] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const t = newPromptText.trim();
                          if (!t) return;
                          setCustomPrompts((prev) => [t, ...prev]);
                          setPromptFilter('custom');
                          setPromptIndex(0);
                          setNewPromptText('');
                          setShowAddPrompt(false);
                          showToast('Added custom prompt');
                        }}
                        className="px-3 py-1 rounded-full text-[11px] font-semibold bg-zinc-900 text-white cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  )}
                </div>
              )}

              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Give this entry a title..."
                className="w-full rounded-xl px-3.5 py-2.5 text-[14px] font-medium focus:outline-none border"
                style={{
                  background: theme.isDark ? 'rgba(255,255,255,0.06)' : '#fafbfd',
                  borderColor: theme.subtleBorder,
                  color: theme.textPrimary,
                }}
              />

              <div className="flex flex-wrap gap-1.5">
                {MOOD_LIST.map((m) => {
                  const active = formMood === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setFormMood(m.key)}
                      className="px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer flex items-center gap-1.5 transition-all"
                      style={{
                        background: active ? m.color : theme.isDark ? 'rgba(255,255,255,0.08)' : '#f1f4f9',
                        color: active ? '#ffffff' : theme.textSecondary,
                      }}
                    >
                      <span className="w-2 h-2 rounded-full" style={{ background: active ? '#ffffff' : m.color }} />
                      {m.label}
                    </button>
                  );
                })}
              </div>

              {/* Privacy indicator badge */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] px-3 py-1.5 rounded-xl bg-violet-500/10 text-violet-700 dark:text-violet-300">
                <span>Private diary mode — your avatar is looking away and covering its eyes</span>
              </div>

              {/* Font Picker & Image Upload Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                  <Type className="w-3.5 h-3.5 mr-1 shrink-0" style={{ color: theme.textMuted }} />
                  {DIARY_FONTS.map((f) => {
                    const active = formFontId === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFormFontId(f.id)}
                        className="px-2.5 py-1 rounded-full text-[11.5px] cursor-pointer whitespace-nowrap transition-all"
                        style={{
                          fontFamily: f.family,
                          background: active ? '#18181b' : theme.subtleBg,
                          color: active ? '#ffffff' : theme.textSecondary,
                        }}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowDoodlePad((v) => !v)}
                    className="px-3 py-1 rounded-full text-[11.5px] font-medium flex items-center gap-1.5 cursor-pointer bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    {showDoodlePad ? 'Close pad' : 'Draw'}
                  </button>
                  <label className="px-3 py-1 rounded-full text-[11.5px] font-medium flex items-center gap-1.5 cursor-pointer bg-sky-500/15 text-sky-700 dark:text-sky-300">
                    <ImagePlus className="w-3.5 h-3.5" />
                    Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleDiaryImageUpload(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              </div>

              {/* Paper Texture, Text Size & Ink Color Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1 flex-wrap">
                  {PAPER_TEXTURES.map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => setFormPaper(pt.id)}
                      className="px-2 py-0.5 rounded-full cursor-pointer font-medium"
                      style={{
                        background: formPaper === pt.id ? '#18181b' : theme.subtleBg,
                        color: formPaper === pt.id ? '#ffffff' : theme.textSecondary,
                      }}
                    >
                      {pt.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span style={{ color: theme.textMuted }}>Size</span>
                  <input
                    type="range"
                    min={12}
                    max={22}
                    value={formFontSize}
                    onChange={(e) => setFormFontSize(Number(e.target.value))}
                    className="w-16 accent-zinc-900"
                  />
                  <label className="flex items-center gap-1 cursor-pointer" title="Text ink color">
                    <Palette className="w-3.5 h-3.5" style={{ color: theme.textMuted }} />
                    <input
                      type="color"
                      value={formTextColor || (theme.isDark ? '#f4f4f5' : '#18181b')}
                      onChange={(e) => setFormTextColor(e.target.value)}
                      className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                  {formTextColor && (
                    <button
                      type="button"
                      onClick={() => setFormTextColor('')}
                      className="text-[10px] underline cursor-pointer"
                      style={{ color: theme.textMuted }}
                    >
                      reset
                    </button>
                  )}
                </div>
              </div>

              {/* Compact Freehand Doodle Pad */}
              {showDoodlePad && (
                <div className="rounded-2xl p-3 space-y-2 border" style={{ borderColor: theme.subtleBorder, background: theme.isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc' }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {['#18181b', '#e11d48', '#2563eb', '#16a34a', '#9333ea', '#f59e0b'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setDoodleColor(c)}
                          className={`w-5 h-5 rounded-full cursor-pointer ${doodleColor === c ? 'ring-2 ring-offset-1 ring-slate-800' : ''}`}
                          style={{ background: c }}
                          aria-label={`Ink ${c}`}
                        />
                      ))}
                      <input
                        type="range"
                        min={1}
                        max={10}
                        value={doodleSize}
                        onChange={(e) => setDoodleSize(Number(e.target.value))}
                        className="w-14 ml-1"
                        title="Brush size"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={clearDoodleCanvas}
                        className="px-2.5 py-1 rounded-full text-[11px] cursor-pointer"
                        style={{ background: theme.subtleBg, color: theme.textSecondary }}
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={attachDoodleToEntry}
                        className="px-3 py-1 rounded-full text-[11px] font-semibold bg-zinc-900 text-white cursor-pointer"
                      >
                        Attach drawing
                      </button>
                    </div>
                  </div>
                  <canvas
                    ref={doodleCanvasRef}
                    width={460}
                    height={190}
                    onPointerDown={handleDoodleDown}
                    onPointerMove={handleDoodleMove}
                    onPointerUp={handleDoodleUp}
                    onPointerLeave={handleDoodleUp}
                    className="w-full h-[160px] rounded-xl border touch-none cursor-crosshair bg-[#fffdf8]"
                    style={{ borderColor: theme.subtleBorder }}
                  />
                </div>
              )}

              {/* Attached Image Preview */}
              {formImage && (
                <div className="relative rounded-2xl overflow-hidden border max-h-48" style={{ borderColor: theme.subtleBorder }}>
                  <img src={formImage} alt="Diary attachment" className="w-full max-h-48 object-cover" />
                  <button
                    type="button"
                    onClick={() => setFormImage('')}
                    aria-label="Remove photo"
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <textarea
                required
                rows={5}
                value={formBody}
                onChange={(e) => setFormBody(e.target.value)}
                placeholder="Write a few honest lines..."
                className="w-full rounded-2xl px-4 py-3 leading-relaxed resize-none focus:outline-none border"
                style={{
                  ...getPaperStyle(formPaper, theme.isDark),
                  fontFamily: DIARY_FONTS.find((f) => f.id === formFontId)?.family || DIARY_FONTS[0].family,
                  fontSize: `${formFontId === 'hand' || formFontId === 'script' ? formFontSize + 4 : formFontSize}px`,
                  borderColor: theme.subtleBorder,
                  color: formTextColor || theme.textPrimary,
                }}
              />

              {/* Playful Stickers Tray */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1" style={{ color: theme.textMuted }}>
                  <Smile className="w-3.5 h-3.5" /> Stamp Stickers
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DIARY_STICKERS.map((st) => {
                    const active = formStickers.includes(st.id);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          setFormStickers((prev) =>
                            prev.includes(st.id) ? prev.filter((x) => x !== st.id) : [...prev, st.id]
                          )
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-transform hover:scale-105 ${
                          active ? 'ring-2 ring-offset-1 ring-slate-800' : 'opacity-75'
                        }`}
                        style={{ background: st.bg, color: st.color }}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {suggestedMood && suggestedMood !== formMood && (
                <button
                  type="button"
                  onClick={() => setFormMood(suggestedMood)}
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium cursor-pointer hover:underline text-indigo-600"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Sounds “{MOOD_BY_KEY[suggestedMood].label}” — apply?
                </button>
              )}

              <input
                type="text"
                value={formTags}
                onChange={(e) => setFormTags(e.target.value)}
                placeholder="Tags separated by commas (e.g., work, win, rest)"
                className="w-full rounded-xl px-3.5 py-2 text-[12.5px] focus:outline-none border"
                style={{
                  background: theme.isDark ? 'rgba(255,255,255,0.06)' : '#fafbfd',
                  borderColor: theme.subtleBorder,
                  color: theme.textPrimary,
                }}
              />

              <div className="flex items-center justify-between gap-2 pt-1">
                {editingEntry ? (
                  <button
                    type="button"
                    onClick={() => {
                      deleteJournalEntry(editingEntry.id);
                      setComposerOpen(false);
                      showToast('Deleted journal entry');
                    }}
                    className="px-3.5 py-2 rounded-full text-[12.5px] font-medium text-rose-600 hover:bg-rose-50 cursor-pointer flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full text-[13px] font-medium cursor-pointer transition-transform active:scale-95"
                  style={{
                    background: theme.isDark ? '#ffe029' : '#16181c',
                    color: theme.isDark ? '#16181c' : '#ffffff',
                  }}
                >
                  {editingEntry ? 'Save changes' : 'Save entry'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
