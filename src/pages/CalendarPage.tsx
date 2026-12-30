import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUpRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  GripVertical,
  Inbox,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CalendarDropBuddy } from '../components/illustrations/DashboardMascots';
import { InteractiveBuddy } from '../components/illustrations/InteractiveBuddy';
import { DotMatrix } from '../components/ui/DotMatrix';
import { usePlanner } from '../context/PlannerContext';
import { addDays, toDateKey } from '../lib/dates';
import { SkyThemeConfig } from '../lib/skyTheme';
import { CalendarEvent, EventCategory } from '../types/planner';

interface CalendarPageProps {
  theme: SkyThemeConfig;
}

type FilterCat = string;

interface TopicDef {
  id: string;
  label: string;
  dot: string;
  bg: string;
  text: string;
  eventCat: EventCategory;
  custom?: boolean;
}

const CUSTOM_TOPICS_KEY = 'grolan-calendar-topics-v1';
const ITEM_TOPICS_KEY = 'grolan-calendar-item-topics-v1';
const CUSTOM_CHIPS_KEY = 'grolan-calendar-custom-chips-v1';

interface CustomChip {
  id: string;
  title: string;
  topic: string;
}

const BASE_TOPICS: TopicDef[] = [
  { id: 'work', label: 'Work', dot: '#3b82f6', bg: '#e4eeff', text: '#2452b3', eventCat: 'work' },
  { id: 'me', label: 'Me', dot: '#8b5cf6', bg: '#ede6ff', text: '#5b36b8', eventCat: 'personal' },
  { id: 'family', label: 'Family', dot: '#ec4899', bg: '#fce4f0', text: '#a32866', eventCat: 'family' },
  { id: 'health', label: 'Health', dot: '#16a34a', bg: '#dcf7e5', text: '#166534', eventCat: 'health' },
  { id: 'money', label: 'Money', dot: '#ca8a04', bg: '#fcf1c7', text: '#855805', eventCat: 'creative' },
  { id: 'trips', label: 'Trips', dot: '#ea580c', bg: '#ffe7dc', text: '#9a3412', eventCat: 'creative' },
];

const FILTER_META: Record<
  string,
  { label: string; dot: string; bg: string; text: string; eventCat: EventCategory }
> = Object.fromEntries(BASE_TOPICS.map((t) => [t.id, t]));

function hexToSoftBg(hex: string) {
  return `${hex}22`;
}

const DATE_TILE_STYLES = [
  { bg: '#ffe4df', text: '#c44038' },
  { bg: '#fde4ef', text: '#be3b73' },
  { bg: '#e3ecff', text: '#355cc4' },
  { bg: '#ebe3ff', text: '#663ec2' },
  { bg: '#dff5e7', text: '#1f7a44' },
];

const WEEKDAYS_MON = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

function formatClock24(hour: number): string {
  const norm = ((hour % 24) + 24) % 24;
  const h = Math.floor(norm);
  const m = Math.round((norm - h) * 60) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function getMonthGridMonday(year: number, monthIndex: number) {
  const first = new Date(year, monthIndex, 1);
  const jsDay = first.getDay(); // 0=Sun..6=Sat
  const offset = (jsDay + 6) % 7; // 0=Mon..6=Sun
  const start = new Date(year, monthIndex, 1 - offset);
  return Array.from({ length: 42 }, (_, i) => {
    const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return {
      dateKey: toDateKey(dt),
      day: dt.getDate(),
      inMonth: dt.getMonth() === monthIndex,
    };
  });
}

function getWeekDatesMonday(anchorDateKey: string): string[] {
  const [y, m, d] = anchorDateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const offset = (dt.getDay() + 6) % 7;
  const mon = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() - offset);
  return Array.from({ length: 7 }, (_, i) => {
    const next = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
    return toDateKey(next);
  });
}

function mapCategoryToFilter(cat: string, title = ''): FilterCat {
  const lower = `${cat} ${title}`.toLowerCase();
  if (lower.includes('trip') || lower.includes('flight') || lower.includes('goa') || lower.includes('travel')) return 'trips';
  if (lower.includes('money') || lower.includes('budget') || lower.includes('pay') || lower.includes('bill') || lower.includes('ink')) return 'money';
  if (lower.includes('health') || lower.includes('run') || lower.includes('yoga') || lower.includes('gym') || lower.includes('swim') || lower.includes('dentist')) return 'health';
  if (lower.includes('family') || lower.includes('ana') || lower.includes('leo') || lower.includes('birthday') || lower.includes('kiki')) return 'family';
  if (lower.includes('work') || lower.includes('deck') || lower.includes('design') || lower.includes('review') || lower.includes('admin') || lower.includes('meeting')) return 'work';
  return 'me';
}

function formatDayHeading(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) return 'Today';
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
}

function formatDaySub(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { day: 'numeric', month: 'long' });
}

function formatRelativeDay(targetKey: string, todayKey: string): string {
  if (targetKey === todayKey) return 'Today';
  const [ty, tm, td] = todayKey.split('-').map(Number);
  const [y, m, d] = targetKey.split('-').map(Number);
  const diff = Math.round((new Date(y, m - 1, d).getTime() - new Date(ty, tm - 1, td).getTime()) / 86400000);
  if (diff === 1) return 'Tomorrow';
  if (diff > 1) return `In ${diff}d`;
  return `${Math.abs(diff)}d ago`;
}

export function CalendarPage({ theme }: CalendarPageProps) {
  const {
    data,
    todayKey,
    addEvent,
    updateEvent,
    deleteEvent,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
    setDialHour,
    setActivePage,
    showToast,
  } = usePlanner();

  const [view, setView] = useState<'month' | 'week'>('month');
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [monthCursor, setMonthCursor] = useState(() => {
    const [y, m] = todayKey.split('-').map(Number);
    return { year: y, month: m - 1 };
  });
  const [activeFilter, setActiveFilter] = useState<FilterCat | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);

  // Custom topics state
  const [customTopics, setCustomTopics] = useState<TopicDef[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_TOPICS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [itemTopics, setItemTopics] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(ITEM_TOPICS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [customChips, setCustomChips] = useState<CustomChip[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_CHIPS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [addingChip, setAddingChip] = useState(false);
  const [newChipTitle, setNewChipTitle] = useState('');
  const [newChipTopic, setNewChipTopic] = useState('me');
  const [addingTopic, setAddingTopic] = useState(false);
  const [newTopicLabel, setNewTopicLabel] = useState('');
  const [newTopicColor, setNewTopicColor] = useState('#0ea5e9');

  useEffect(() => {
    try { localStorage.setItem(CUSTOM_TOPICS_KEY, JSON.stringify(customTopics)); } catch { /* ignore */ }
  }, [customTopics]);
  useEffect(() => {
    try { localStorage.setItem(ITEM_TOPICS_KEY, JSON.stringify(itemTopics)); } catch { /* ignore */ }
  }, [itemTopics]);
  useEffect(() => {
    try { localStorage.setItem(CUSTOM_CHIPS_KEY, JSON.stringify(customChips)); } catch { /* ignore */ }
  }, [customChips]);

  const allTopics = useMemo(() => [...BASE_TOPICS, ...customTopics], [customTopics]);
  const topicLookup = useMemo(() => {
    const map: Record<string, TopicDef> = {};
    allTopics.forEach((t) => { map[t.id] = t; });
    return map;
  }, [allTopics]);
  const getTopicMeta = (id: string): TopicDef =>
    topicLookup[id] || topicLookup.me || BASE_TOPICS[1];

  // Drag & drop state
  const [dragPayload, setDragPayload] = useState<{ kind: 'event' | 'task' | 'custom_chip'; id: string; title?: string; topic?: string } | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);

  // Add to selected day form state
  const [addKind, setAddKind] = useState<'event' | 'task'>('event');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCat, setDraftCat] = useState<FilterCat>('me');
  const [draftTime, setDraftTime] = useState('all');
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Press N to focus Add form
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 'n' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const monthNameOnly = new Date(monthCursor.year, monthCursor.month, 1).toLocaleDateString('en-US', {
    month: 'long',
  });
  const monthFullLabel = new Date(monthCursor.year, monthCursor.month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const daysInMonth = new Date(monthCursor.year, monthCursor.month + 1, 0).getDate();

  const monthCells = useMemo(
    () => getMonthGridMonday(monthCursor.year, monthCursor.month),
    [monthCursor]
  );
  const weekDates = useMemo(() => getWeekDatesMonday(selectedDate), [selectedDate]);

  // Unified items for calendar display
  const allMonthItems = useMemo(() => {
    const evs = data.events.map((e) => ({
      id: e.id,
      kind: 'event' as const,
      title: e.title,
      date: e.date,
      hour: e.startHour,
      duration: e.durationHours || 1,
      location: e.location || '',
      filter: itemTopics[e.id] && topicLookup[itemTopics[e.id]] ? itemTopics[e.id] : mapCategoryToFilter(e.category, e.title),
      completed: false,
    }));
    const tks = data.tasks.map((t) => ({
      id: t.id,
      kind: 'task' as const,
      title: t.title,
      date: t.date,
      hour: t.hour,
      duration: t.duration || 0.75,
      location: t.notes || '',
      filter: itemTopics[t.id] && topicLookup[itemTopics[t.id]] ? itemTopics[t.id] : topicLookup[t.category.toLowerCase()] ? t.category.toLowerCase() : mapCategoryToFilter(t.category, t.title),
      completed: t.completed,
    }));
    return [...evs, ...tks].sort((a, b) => a.hour - b.hour);
  }, [data.events, data.tasks, itemTopics, topicLookup]);

  // Category counts for the current viewed month
  const categoryCounts = useMemo(() => {
    const prefix = `${monthCursor.year}-${String(monthCursor.month + 1).padStart(2, '0')}`;
    const counts: Record<string, number> = {};
    allTopics.forEach((t) => { counts[t.id] = 0; });
    allMonthItems.forEach((item) => {
      if (item.date.startsWith(prefix)) counts[item.filter] = (counts[item.filter] || 0) + 1;
    });
    return counts;
  }, [allMonthItems, monthCursor, allTopics]);

  const filteredItems = useMemo(
    () => (activeFilter ? allMonthItems.filter((i) => i.filter === activeFilter) : allMonthItems),
    [allMonthItems, activeFilter]
  );

  const itemsByDate = useMemo(() => {
    const map: Record<string, typeof filteredItems> = {};
    filteredItems.forEach((item) => {
      if (!map[item.date]) map[item.date] = [];
      map[item.date].push(item);
    });
    return map;
  }, [filteredItems]);

  // Dot-matrix month density columns (1..daysInMonth)
  const monthPrefix = `${monthCursor.year}-${String(monthCursor.month + 1).padStart(2, '0')}`;
  const densityDays = useMemo(() => {
    return Array.from({ length: daysInMonth }, (_, i) => {
      const dayNum = i + 1;
      const dk = `${monthPrefix}-${String(dayNum).padStart(2, '0')}`;
      const count = allMonthItems.filter((it) => it.date === dk).length;
      return { dayNum, dateKey: dk, count };
    });
  }, [daysInMonth, monthPrefix, allMonthItems]);

  const totalMonthPlanned = densityDays.reduce((sum, d) => sum + d.count, 0);
  const selectedDayItems = useMemo(
    () => allMonthItems.filter((it) => it.date === selectedDate),
    [allMonthItems, selectedDate]
  );
  const bookedHours = useMemo(
    () => selectedDayItems.reduce((sum, it) => sum + (it.duration || 0.75), 0),
    [selectedDayItems]
  );

  // Draggable "To schedule" inbox chips (uncompleted tasks + user custom chips)
  const inboxChips = useMemo(
    () => [
      ...customChips.map((c) => ({
        id: c.id,
        kind: 'custom_chip' as const,
        title: c.title,
        filter: topicLookup[c.topic] ? c.topic : 'me',
      })),
      ...data.tasks
        .filter((t) => !t.completed)
        .slice(0, 9)
        .map((t) => ({
          id: t.id,
          kind: 'task' as const,
          title: t.title,
          filter: itemTopics[t.id] && topicLookup[itemTopics[t.id]] ? itemTopics[t.id] : topicLookup[t.category.toLowerCase()] ? t.category.toLowerCase() : mapCategoryToFilter(t.category, t.title),
        })),
    ],
    [data.tasks, customChips, itemTopics, topicLookup]
  );

  // Coming up (next 8 across events, tasks, and assignments)
  const comingUpNext = useMemo(() => {
    const merged: {
      id: string;
      date: string;
      title: string;
      meta: string;
      sortHour: number;
    }[] = [];

    data.events.forEach((e) => {
      if (e.date >= todayKey) {
        merged.push({
          id: `ev-${e.id}`,
          date: e.date,
          title: e.title,
          meta: `${formatClock24(e.startHour)} · ${e.location || FILTER_META[mapCategoryToFilter(e.category, e.title)].label}`,
          sortHour: e.startHour,
        });
      }
    });
    data.tasks.forEach((t) => {
      if (!t.completed && t.date >= todayKey) {
        merged.push({
          id: `tk-${t.id}`,
          date: t.date,
          title: t.title,
          meta: `Task · ${FILTER_META[mapCategoryToFilter(t.category, t.title)].label}`,
          sortHour: t.hour,
        });
      }
    });
    data.assignments.forEach((a) => {
      if (!a.done && a.dueDate && a.dueDate >= todayKey) {
        merged.push({
          id: `as-${a.id}`,
          date: a.dueDate,
          title: a.title,
          meta: `Due · ${a.subject}`,
          sortHour: 18,
        });
      }
    });

    return merged
      .sort((a, b) => a.date.localeCompare(b.date) || a.sortHour - b.sortHour)
      .slice(0, 8);
  }, [data.events, data.tasks, data.assignments, todayKey]);

  const handleDropOnDate = (targetDate: string) => {
    setDragOverDate(null);
    if (!dragPayload) return;
    if (dragPayload.kind === 'custom_chip' && dragPayload.title) {
      const topicId = dragPayload.topic || 'me';
      addTask({
        title: dragPayload.title,
        date: targetDate,
        hour: 9,
        duration: 0.75,
        priority: 'medium',
        category: topicId,
        completed: false,
        notes: '',
      });
      setCustomChips((prev) => prev.filter((c) => c.id !== dragPayload.id));
      showToast(`Scheduled "${dragPayload.title}" on ${formatDaySub(targetDate)}`);
    } else if (dragPayload.kind === 'event') {
      updateEvent(dragPayload.id, { date: targetDate });
      showToast(`Moved event to ${formatDaySub(targetDate)}`);
    } else if (dragPayload.kind === 'task') {
      updateTask(dragPayload.id, { date: targetDate });
      showToast(`Scheduled task on ${formatDaySub(targetDate)}`);
    }
    setSelectedDate(targetDate);
    setDragPayload(null);
  };

  const handleAddCustomTopic = () => {
    const label = newTopicLabel.trim();
    if (!label) return;
    const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `topic-${Date.now()}`;
    if (topicLookup[slug]) {
      setDraftCat(slug);
      setNewTopicLabel('');
      setAddingTopic(false);
      showToast(`Topic "${label}" already exists`);
      return;
    }
    const next: TopicDef = {
      id: slug,
      label,
      dot: newTopicColor,
      bg: hexToSoftBg(newTopicColor),
      text: newTopicColor,
      eventCat: 'personal',
      custom: true,
    };
    setCustomTopics((prev) => [...prev, next]);
    setDraftCat(slug);
    setNewTopicLabel('');
    setAddingTopic(false);
    showToast(`Added custom topic "${label}"`);
  };

  const handleAddCustomChip = (e: FormEvent) => {
    e.preventDefault();
    const title = newChipTitle.trim();
    if (!title) return;
    setCustomChips((prev) => [{ id: `chip-${Date.now()}`, title, topic: newChipTopic }, ...prev]);
    setNewChipTitle('');
    setAddingChip(false);
    showToast(`Added "${title}" to drag tray`);
  };

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    const hourVal = draftTime === 'all' ? 9 : parseFloat(draftTime);
    const meta = getTopicMeta(draftCat);
    if (addKind === 'event') {
      addEvent({
        title: draftTitle.trim(),
        date: selectedDate,
        startHour: hourVal,
        durationHours: 1,
        category: meta.eventCat,
        location: meta.label,
        notes: '',
      });
      showToast(`Added event (${meta.label}) on ${formatDaySub(selectedDate)}`);
    } else {
      addTask({
        title: draftTitle.trim(),
        date: selectedDate,
        hour: hourVal,
        duration: 0.75,
        priority: 'medium',
        category: meta.id,
        completed: false,
        notes: '',
      });
      showToast(`Added task (${meta.label}) to ${formatDaySub(selectedDate)}`);
    }
    setDraftTitle('');
  };

  const jumpMonth = (delta: number) => {
    setMonthCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const jumpToday = () => {
    const [y, m] = todayKey.split('-').map(Number);
    setMonthCursor({ year: y, month: m - 1 });
    setSelectedDate(todayKey);
  };

  // Weekly review stats
  const weeklyStats = useMemo(() => {
    const weekSet = new Set(weekDates);
    const doneTasks = data.tasks.filter((t) => weekSet.has(t.date) && t.completed).length;
    const totalTasks = data.tasks.filter((t) => weekSet.has(t.date)).length;
    const eventsCount = data.events.filter((e) => weekSet.has(e.date)).length;
    const habitsHit = data.habits.reduce(
      (sum, h) => sum + h.completedDates.filter((dk) => weekSet.has(dk)).length,
      0
    );
    const studyHrs = weekDates.reduce((sum, dk) => sum + (data.studyByDate[dk] || 0), 0);
    return { doneTasks, totalTasks, eventsCount, habitsHit, studyHrs };
  }, [weekDates, data.tasks, data.events, data.habits, data.studyByDate]);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* ================================================================= */}
      {/* HEADER: Title + Party-hat mascot | Month/Week · Today · Review    */}
      {/* ================================================================= */}
      <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
        <div>
          <div className="flex items-center gap-3">
            <h1
              className="text-[40px] sm:text-[48px] font-light leading-[1.04] tracking-[-0.035em]"
              style={{ color: theme.textPrimary }}
            >
              Every date, one place
            </h1>
            <InteractiveBuddy messages={['Big day ahead!', 'Stay on track!', 'Time flows!', 'Plan calm!']}>
              <CalendarDropBuddy className="w-11 h-13 sm:w-12 sm:h-14 shrink-0 -mb-1" />
            </InteractiveBuddy>
          </div>
          <p className="text-[14px] mt-1.5" style={{ color: theme.textSecondary }}>
            Drag things between days, or click any day to add something.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Month / Week segmented pill */}
          <div
            className="flex items-center p-1 rounded-full"
            style={{
              background: theme.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.84)',
              border: `1px solid ${theme.cardBorder}`,
            }}
          >
            {(['month', 'week'] as const).map((m) => {
              const active = view === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setView(m)}
                  className="px-4 py-1.5 rounded-full text-[13px] font-medium capitalize cursor-pointer transition-all"
                  style={{
                    background: active ? (theme.isDark ? '#ffe029' : '#16181c') : 'transparent',
                    color: active ? (theme.isDark ? '#16181c' : '#ffffff') : theme.textSecondary,
                  }}
                >
                  {m}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={jumpToday}
            className="px-4 py-2 rounded-full text-[13px] font-medium cursor-pointer transition-transform hover:scale-105"
            style={{
              background: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.88)',
              border: `1px solid ${theme.cardBorder}`,
              color: theme.textPrimary,
            }}
          >
            Today
          </button>

          <button
            type="button"
            onClick={() => setReviewOpen(true)}
            className="px-4 py-2 rounded-full text-[13px] font-medium flex items-center gap-1.5 cursor-pointer transition-transform hover:scale-105 active:scale-95"
            style={{
              background: theme.isDark ? '#ffe029' : '#16181c',
              color: theme.isDark ? '#16181c' : '#ffffff',
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Weekly review
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* BLUE -> VIOLET -> MAGENTA DOT-MATRIX MONTH DENSITY BANNER         */}
      {/* ================================================================= */}
      <section
        className="clay-tile p-5 sm:p-6 text-white overflow-hidden"
        style={{
          background: 'linear-gradient(108deg, #4373e8 0%, #6d5edd 44%, #a152c0 80%, #c85c9e 100%)',
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center gap-6">
          {/* Left summary block */}
          <div className="lg:w-[210px] shrink-0 flex flex-col justify-between gap-4">
            <h2 className="text-[24px] font-normal tracking-tight">{monthNameOnly}</h2>

            <div className="flex items-end gap-3">
              <DotMatrix value={totalMonthPlanned} dotSize={4.2} gap={2.1} color="#ffffff" />
              <div className="text-[12.5px] leading-tight pb-0.5 opacity-95">
                <p>things</p>
                <p>planned</p>
              </div>
            </div>

            <p className="text-[12px] font-medium opacity-90 tabular-nums">
              {formatDaySub(selectedDate)}: {selectedDayItems.length} planned
            </p>
          </div>

          {/* Right 31-day vertical dot columns */}
          <div className="flex-1 overflow-x-auto pb-1">
            <div className="flex items-end justify-between gap-1.5 min-w-[460px]">
              {densityDays.map((d) => {
                const isSelected = d.dateKey === selectedDate;
                const isToday = d.dateKey === todayKey;
                const litCount = isSelected ? 10 : Math.min(10, Math.max(0, d.count));
                const showLabel =
                  d.dayNum === 1 ||
                  d.dayNum % 5 === 1 ||
                  d.dayNum === daysInMonth ||
                  isSelected ||
                  isToday;
                return (
                  <button
                    key={d.dateKey}
                    type="button"
                    onClick={() => setSelectedDate(d.dateKey)}
                    className="flex flex-col items-center gap-1.5 px-1 py-1.5 rounded-full cursor-pointer transition-colors hover:bg-white/10"
                    style={{
                      background: isSelected ? 'rgba(255,255,255,0.22)' : 'transparent',
                    }}
                    title={`${d.dayNum} ${monthNameOnly}: ${d.count} planned`}
                  >
                    <div className="flex flex-col-reverse gap-[4.5px]">
                      {Array.from({ length: 10 }, (_, r) => {
                        const lit = r < litCount;
                        return (
                          <span
                            key={r}
                            className="w-[7px] h-[7px] rounded-full transition-transform"
                            style={{
                              background: lit
                                ? isSelected
                                  ? '#ffe029'
                                  : '#ffffff'
                                : 'rgba(255,255,255,0.24)',
                            }}
                          />
                        );
                      })}
                    </div>
                    <span
                      className="text-[10.5px] tabular-nums leading-none"
                      style={{
                        opacity: showLabel ? 1 : 0,
                        fontWeight: isSelected || isToday ? 700 : 400,
                      }}
                    >
                      {d.dayNum}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* MAIN WHITE CALENDAR CARD: Nav · Filters · To Schedule · Grid      */}
      {/* ================================================================= */}
      <section className="grolan-card p-5 sm:p-6 space-y-5">
        {/* Top toolbar: < > December 2026 + Colored category pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => jumpMonth(-1)}
              aria-label="Previous month"
              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors"
              style={{
                background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#f6f7fb',
                color: theme.textPrimary,
              }}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => jumpMonth(1)}
              aria-label="Next month"
              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors"
              style={{
                background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#f6f7fb',
                color: theme.textPrimary,
              }}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <h2 className="text-[22px] font-normal tracking-tight ml-1" style={{ color: theme.textPrimary }}>
              {monthFullLabel}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {allTopics.map((meta) => {
              const active = activeFilter === meta.id;
              return (
                <div key={meta.id} className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setActiveFilter(active ? null : meta.id)}
                    className="px-3 py-1 rounded-full text-[12px] font-medium flex items-center gap-1.5 cursor-pointer transition-transform hover:scale-105"
                    style={{
                      background: meta.bg,
                      color: meta.text,
                      boxShadow: active ? `0 0 0 2px ${meta.dot}` : undefined,
                      opacity: activeFilter && !active ? 0.48 : 1,
                    }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: meta.dot }} />
                    <span>{meta.label}</span>
                    <span className="opacity-70 tabular-nums">{categoryCounts[meta.id] || 0}</span>
                  </button>
                  {meta.custom && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomTopics((prev) => prev.filter((t) => t.id !== meta.id));
                        if (activeFilter === meta.id) setActiveFilter(null);
                        if (draftCat === meta.id) setDraftCat('me');
                      }}
                      title={`Delete topic ${meta.label}`}
                      className="ml-0.5 p-0.5 opacity-50 hover:opacity-100 cursor-pointer"
                      style={{ color: theme.textMuted }}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Dashed "To schedule" Draggable Inbox Tray (Customizable add/delete/drag) */}
        <div
          className="rounded-2xl px-4 py-3.5 space-y-2.5"
          style={{
            border: `1.5px dashed ${theme.isDark ? 'rgba(255,255,255,0.16)' : 'rgba(130, 140, 165, 0.28)'}`,
            background: theme.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(248, 250, 253, 0.72)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] flex items-center gap-1.5" style={{ color: theme.textSecondary }}>
              <Inbox className="w-3.5 h-3.5" />
              To schedule · drag onto a day, or tap to add to {formatDaySub(selectedDate)}
            </p>
            <button
              type="button"
              onClick={() => setAddingChip((v) => !v)}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              style={{ background: theme.isDark ? 'rgba(255,255,255,0.12)' : '#18181b', color: '#ffffff' }}
            >
              <Plus className="w-3 h-3" /> Add chip
            </button>
          </div>

          {addingChip && (
            <form onSubmit={handleAddCustomChip} className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                autoFocus
                value={newChipTitle}
                onChange={(e) => setNewChipTitle(e.target.value)}
                placeholder="New draggable item..."
                className="sunny-input flex-1 min-w-[160px] rounded-full px-3 py-1.5 text-xs outline-none"
              />
              <select
                value={newChipTopic}
                onChange={(e) => setNewChipTopic(e.target.value)}
                className="sunny-input rounded-full px-3 py-1.5 text-xs outline-none"
              >
                {allTopics.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
              <button type="submit" className="px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-600 text-white cursor-pointer">
                Add
              </button>
              <button type="button" onClick={() => setAddingChip(false)} className="px-2 py-1 text-xs cursor-pointer" style={{ color: theme.textMuted }}>
                Cancel
              </button>
            </form>
          )}

          <div className="flex flex-wrap gap-2">
            {inboxChips.length === 0 ? (
              <span className="text-xs" style={{ color: theme.textMuted }}>
                Nothing in your tray yet — click &ldquo;+ Add chip&rdquo; to create draggable items.
              </span>
            ) : (
              inboxChips.map((chip) => {
                const meta = getTopicMeta(chip.filter);
                return (
                  <div
                    key={`${chip.kind}-${chip.id}`}
                    draggable
                    onDragStart={() =>
                      setDragPayload({ kind: chip.kind, id: chip.id, title: chip.title, topic: chip.filter })
                    }
                    onDragEnd={() => {
                      setDragPayload(null);
                      setDragOverDate(null);
                    }}
                    className="pl-2.5 pr-1.5 py-1 rounded-full text-[12.5px] font-medium flex items-center gap-1.5 cursor-grab active:cursor-grabbing transition-transform hover:-translate-y-0.5"
                    style={{
                      background: theme.isDark ? 'rgba(255,255,255,0.09)' : '#ffffff',
                      border: `1px solid ${theme.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(20,22,26,0.08)'}`,
                      color: theme.textPrimary,
                      boxShadow: '0 4px 12px -8px rgba(32, 42, 68, 0.14)',
                    }}
                  >
                    <GripVertical className="w-3 h-3 opacity-40 shrink-0" />
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: meta.dot }} />
                    <button
                      type="button"
                      onClick={() => {
                        if (chip.kind === 'custom_chip') {
                          addTask({
                            title: chip.title,
                            date: selectedDate,
                            hour: 9,
                            duration: 0.75,
                            priority: 'medium',
                            category: chip.filter,
                            completed: false,
                            notes: '',
                          });
                          setCustomChips((prev) => prev.filter((c) => c.id !== chip.id));
                        } else {
                          updateTask(chip.id, { date: selectedDate });
                        }
                        showToast(`Scheduled "${chip.title}" on ${formatDaySub(selectedDate)}`);
                      }}
                      className="truncate max-w-[180px] cursor-pointer text-left"
                      title={`Tap to schedule on ${formatDaySub(selectedDate)}`}
                    >
                      {chip.title}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (chip.kind === 'custom_chip') {
                          setCustomChips((prev) => prev.filter((c) => c.id !== chip.id));
                        } else {
                          deleteTask(chip.id);
                        }
                        showToast(`Removed "${chip.title}"`);
                      }}
                      aria-label={`Delete ${chip.title}`}
                      className="p-0.5 rounded-full hover:bg-rose-500/15 text-rose-500/75 hover:text-rose-600 cursor-pointer shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Month Grid OR Week View */}
        {view === 'month' ? (
          <div>
            <div className="grid grid-cols-7 gap-2 mb-2">
              {WEEKDAYS_MON.map((w) => (
                <div
                  key={w}
                  className="text-center text-[11px] font-medium tracking-wider py-1"
                  style={{ color: theme.textMuted }}
                >
                  {w}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {monthCells.map((cell) => {
                const items = itemsByDate[cell.dateKey] || [];
                const isSelected = cell.dateKey === selectedDate;
                const isToday = cell.dateKey === todayKey;
                const isDragOver = dragOverDate === cell.dateKey;
                return (
                  <div
                    key={cell.dateKey}
                    onClick={() => setSelectedDate(cell.dateKey)}
                    onDoubleClick={() => {
                      setSelectedDate(cell.dateKey);
                      inputRef.current?.focus();
                      inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverDate(cell.dateKey);
                    }}
                    onDragLeave={() => {
                      if (dragOverDate === cell.dateKey) setDragOverDate(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDropOnDate(cell.dateKey);
                    }}
                    className="min-h-[96px] sm:min-h-[108px] rounded-2xl p-2 flex flex-col gap-1 transition-all cursor-pointer group"
                    style={{
                      background: isDragOver
                        ? theme.isDark
                          ? 'rgba(255,224,41,0.18)'
                          : '#fff9cc'
                        : isSelected
                          ? theme.isDark
                            ? 'rgba(255,255,255,0.12)'
                            : '#f0f4ff'
                          : theme.isDark
                            ? 'rgba(255,255,255,0.035)'
                            : '#f8f9fc',
                      border: `1.5px solid ${
                        isDragOver
                          ? '#ffe029'
                          : isSelected
                            ? '#7382f6'
                            : 'transparent'
                      }`,
                      opacity: cell.inMonth ? 1 : 0.42,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="w-6 h-6 rounded-full text-[12px] font-medium flex items-center justify-center tabular-nums"
                        style={
                          isToday
                            ? { background: '#ffe029', color: '#18181b', fontWeight: 700 }
                            : { color: theme.textPrimary }
                        }
                      >
                        {cell.day}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDate(cell.dateKey);
                          inputRef.current?.focus();
                          inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }}
                        aria-label={`Add item to ${cell.dateKey}`}
                        className="w-5 h-5 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        style={{
                          background: theme.isDark ? 'rgba(255,255,255,0.16)' : '#ffffff',
                          color: theme.textSecondary,
                        }}
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="space-y-1 flex-1 min-w-0">
                      {items.slice(0, 3).map((item) => {
                        const meta = FILTER_META[item.filter];
                        return (
                          <div
                            key={`${item.kind}-${item.id}`}
                            draggable
                            onDragStart={(e) => {
                              e.stopPropagation();
                              setDragPayload({ kind: item.kind, id: item.id });
                            }}
                            onDragEnd={() => {
                              setDragPayload(null);
                              setDragOverDate(null);
                            }}
                            className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-medium truncate cursor-grab active:cursor-grabbing ${
                              item.completed ? 'line-through opacity-50' : ''
                            }`}
                            style={{ background: meta.bg, color: meta.text }}
                            title={`${formatClock24(item.hour)} · ${item.title}`}
                          >
                            {item.title}
                          </div>
                        );
                      })}
                      {items.length > 3 && (
                        <p className="text-[10px] pl-1 tabular-nums" style={{ color: theme.textMuted }}>
                          +{items.length - 3} more
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-7 gap-2.5">
            {weekDates.map((dk, idx) => {
              const items = itemsByDate[dk] || [];
              const isSelected = dk === selectedDate;
              const isToday = dk === todayKey;
              return (
                <div
                  key={dk}
                  onClick={() => setSelectedDate(dk)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverDate(dk);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropOnDate(dk);
                  }}
                  className="min-h-[240px] rounded-2xl p-3 flex flex-col gap-2 cursor-pointer"
                  style={{
                    background: isSelected
                      ? theme.isDark
                        ? 'rgba(255,255,255,0.12)'
                        : '#f0f4ff'
                      : theme.isDark
                        ? 'rgba(255,255,255,0.04)'
                        : '#f8f9fc',
                    border: `1.5px solid ${dragOverDate === dk ? '#ffe029' : isSelected ? '#7382f6' : 'transparent'}`,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium" style={{ color: theme.textMuted }}>
                      {WEEKDAYS_MON[idx]}
                    </span>
                    <span
                      className="w-6 h-6 rounded-full text-[12px] font-semibold flex items-center justify-center tabular-nums"
                      style={isToday ? { background: '#ffe029', color: '#18181b' } : { color: theme.textPrimary }}
                    >
                      {Number(dk.slice(8))}
                    </span>
                  </div>
                  <div className="space-y-1.5 flex-1">
                    {items.map((item) => {
                      const meta = getTopicMeta(item.filter);
                      return (
                        <div
                          key={`${item.kind}-${item.id}`}
                          draggable
                          onDragStart={(e) => {
                            e.stopPropagation();
                            setDragPayload({ kind: item.kind, id: item.id });
                          }}
                          className="p-2 rounded-xl text-[11.5px] cursor-grab"
                          style={{ background: meta.bg, color: meta.text }}
                        >
                          <p className="font-mono text-[10px] opacity-75">{formatClock24(item.hour)}</p>
                          <p className="font-medium leading-snug">{item.title}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <p className="text-[12px] pt-1" style={{ color: theme.textMuted }}>
          Drag your events to another day · double-click a day, or its +, to add
        </p>
      </section>

      {/* ================================================================= */}
      {/* LOWER SPLIT (Screenshot 2): Today Schedule | Add + Coming Up      */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Selected Day Schedule */}
        <section className="lg:col-span-6 grolan-card p-5 sm:p-6 flex flex-col">
          <div className="mb-4">
            <h2 className="text-[20px] font-normal flex items-center gap-2 tracking-tight" style={{ color: theme.textPrimary }}>
              <CalendarIcon className="w-5 h-5 text-blue-500 stroke-[1.8]" />
              {formatDayHeading(selectedDate, todayKey)}
            </h2>
            <p className="text-[12.5px] mt-1 tabular-nums" style={{ color: theme.textMuted }}>
              {formatDaySub(selectedDate)} · {selectedDayItems.length} things · {bookedHours.toFixed(1)}h booked
            </p>
          </div>

          <div className="flex items-center justify-between text-[12px] font-medium mb-2 pb-1.5 border-b" style={{ borderColor: theme.subtleBorder, color: theme.textSecondary }}>
            <span>Schedule</span>
            <span className="tabular-nums">{selectedDayItems.length}</span>
          </div>

          <div className="divide-y flex-1" style={{ borderColor: theme.subtleBorder }}>
            {selectedDayItems.length === 0 ? (
              <p className="text-sm py-10 text-center" style={{ color: theme.textMuted }}>
                An open day. Use the panel on the right to add an event or task.
              </p>
            ) : (
              selectedDayItems.map((item) => {
                const meta = getTopicMeta(item.filter);
                return (
                  <div
                    key={`${item.kind}-${item.id}`}
                    className="py-3 flex items-start gap-3.5 group"
                    style={{ borderColor: theme.subtleBorder }}
                  >
                    <span className="w-11 text-[12px] tabular-nums pt-0.5 shrink-0" style={{ color: theme.textMuted }}>
                      {formatClock24(item.hour)}
                    </span>
                    <span
                      className="w-1 h-9 rounded-full shrink-0 mt-0.5"
                      style={{ background: meta.dot }}
                    />
                    <div className="flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.kind === 'task') toggleTask(item.id);
                          else {
                            setDialHour(item.hour);
                            setActivePage('today');
                          }
                        }}
                        className={`text-left text-[14.5px] font-normal truncate block w-full cursor-pointer ${
                          item.completed ? 'line-through opacity-45' : ''
                        }`}
                        style={{ color: theme.textPrimary }}
                      >
                        {item.title}
                      </button>
                      <div className="flex items-center flex-wrap gap-1.5 text-[11.5px] mt-0.5" style={{ color: theme.textMuted }}>
                        {item.location && (
                          <span className="inline-flex items-center gap-0.5">
                            <MapPin className="w-3 h-3" />
                            {item.location}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setDialHour(item.hour);
                            setActivePage('today');
                          }}
                          className="inline-flex items-center gap-0.5 font-medium hover:underline cursor-pointer"
                          style={{ color: theme.textSecondary }}
                        >
                          Today’s plan <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    {item.kind === 'event' && (
                      <button
                        type="button"
                        onClick={() => deleteEvent(item.id)}
                        aria-label="Delete event"
                        className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        style={{ color: theme.textMuted }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Add to Today + Coming up (next 8) */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {/* Add to selected day card */}
          <section className="grolan-card p-5 sm:p-6">
            <h2 className="text-[19px] font-normal flex items-center gap-1.5 tracking-tight" style={{ color: theme.textPrimary }}>
              <Plus className="w-4 h-4 text-violet-500" />
              Add to {selectedDate === todayKey ? 'today' : formatDaySub(selectedDate)}
            </h2>
            <p className="text-[12px] mt-0.5 mb-3.5" style={{ color: theme.textMuted }}>
              Pick a day above · press N to add from anywhere
            </p>

            {/* Event / Task toggle */}
            <div
              className="grid grid-cols-2 p-1 rounded-full mb-3"
              style={{ background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#f4f5f8' }}
            >
              {(['event', 'task'] as const).map((k) => {
                const active = addKind === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setAddKind(k)}
                    className="py-1.5 rounded-full text-[13px] font-medium capitalize cursor-pointer transition-all"
                    style={{
                      background: active ? (theme.isDark ? 'rgba(255,255,255,0.16)' : '#ffffff') : 'transparent',
                      color: theme.textPrimary,
                      boxShadow: active && !theme.isDark ? '0 3px 10px -4px rgba(0,0,0,0.14)' : undefined,
                    }}
                  >
                    {k}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3">
              <input
                ref={inputRef}
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder={`Add to ${selectedDate === todayKey ? 'today' : formatDaySub(selectedDate)}...`}
                className="w-full rounded-full px-4 py-2.5 text-[13.5px] focus:outline-none"
                style={{
                  background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#f5f6f9',
                  color: theme.textPrimary,
                }}
              />

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={draftCat}
                  onChange={(e) => {
                    if (e.target.value === '__new__') {
                      setAddingTopic(true);
                    } else {
                      setDraftCat(e.target.value);
                    }
                  }}
                  aria-label="Topic"
                  className="rounded-full px-4 py-2 text-[13px] focus:outline-none cursor-pointer"
                  style={{
                    background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#f5f6f9',
                    color: theme.textPrimary,
                  }}
                >
                  {allTopics.map((t) => (
                    <option key={t.id} value={t.id} className="text-slate-900 bg-white">
                      {t.label}
                    </option>
                  ))}
                  <option value="__new__" className="text-slate-900 bg-white font-semibold">
                    + New custom topic…
                  </option>
                </select>

                <select
                  value={draftTime}
                  onChange={(e) => setDraftTime(e.target.value)}
                  aria-label="Time"
                  className="rounded-full px-4 py-2 text-[13px] focus:outline-none cursor-pointer tabular-nums"
                  style={{
                    background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#f5f6f9',
                    color: theme.textPrimary,
                  }}
                >
                  <option value="all" className="text-slate-900 bg-white">All day</option>
                  {Array.from({ length: 16 }, (_, i) => i + 7).map((h) => (
                    <option key={h} value={String(h)} className="text-slate-900 bg-white">
                      {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </div>

              {addingTopic && (
                <div className="flex items-center gap-2 p-2.5 rounded-2xl" style={{ background: theme.isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9' }}>
                  <input
                    type="text"
                    value={newTopicLabel}
                    onChange={(e) => setNewTopicLabel(e.target.value)}
                    placeholder="Topic name (e.g. Coding, Faith)"
                    className="sunny-input flex-1 rounded-full px-3 py-1.5 text-xs outline-none"
                  />
                  <input
                    type="color"
                    value={newTopicColor}
                    onChange={(e) => setNewTopicColor(e.target.value)}
                    className="w-7 h-7 rounded-full border-0 cursor-pointer bg-transparent"
                    title="Pick topic color"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomTopic}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold bg-zinc-900 text-white cursor-pointer"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingTopic(false)}
                    className="p-1 cursor-pointer"
                    style={{ color: theme.textMuted }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-full text-[13.5px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-[0.98]"
                style={{
                  background: draftTitle.trim() ? '#16181c' : theme.isDark ? 'rgba(255,255,255,0.18)' : '#7f838b',
                  color: '#ffffff',
                }}
              >
                <Plus className="w-4 h-4" />
                Add {addKind}
              </button>
            </form>
          </section>

          {/* Coming up (next 8 from every page) */}
          <section className="grolan-card p-5 sm:p-6 flex-1">
            <h2 className="text-[19px] font-normal flex items-center gap-2 tracking-tight" style={{ color: theme.textPrimary }}>
              <Clock className="w-4 h-4 text-rose-500" />
              Coming up
            </h2>
            <p className="text-[12px] mt-0.5 mb-3.5" style={{ color: theme.textMuted }}>
              The next eight, from every page
            </p>

            <div className="divide-y" style={{ borderColor: theme.subtleBorder }}>
              {comingUpNext.length === 0 ? (
                <p className="text-xs py-6 text-center" style={{ color: theme.textMuted }}>
                  Nothing upcoming right now. Enjoy the quiet!
                </p>
              ) : (
                comingUpNext.map((item, idx) => {
                  const tile = DATE_TILE_STYLES[idx % DATE_TILE_STYLES.length];
                  const [y, m, d] = item.date.split('-').map(Number);
                  const monthShort = new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedDate(item.date)}
                      className="w-full py-2.5 flex items-center gap-3 text-left cursor-pointer hover:opacity-85 transition-opacity"
                      style={{ borderColor: theme.subtleBorder }}
                    >
                      <div
                        className="w-10 h-11 rounded-xl flex flex-col items-center justify-center shrink-0 leading-none"
                        style={{ background: tile.bg, color: tile.text }}
                      >
                        <span className="text-[8.5px] font-semibold tracking-wider">{monthShort}</span>
                        <span className="text-[15px] font-bold tabular-nums mt-0.5">{d}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13.5px] font-medium truncate" style={{ color: theme.textPrimary }}>
                          {item.title}
                        </p>
                        <p className="text-[11.5px] truncate mt-0.5" style={{ color: theme.textMuted }}>
                          {item.meta}
                        </p>
                      </div>
                      <span
                        className="px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0"
                        style={{
                          background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#f2f4f8',
                          color: theme.textSecondary,
                        }}
                      >
                        {formatRelativeDay(item.date, todayKey)}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Weekly Review Modal */}
      <AnimatePresence>
        {reviewOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setReviewOpen(false)}
            className="fixed inset-0 z-50 bg-black/35 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="grolan-card max-w-md w-full p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[22px] font-normal tracking-tight" style={{ color: theme.textPrimary }}>
                    Weekly review
                  </h3>
                  <p className="text-xs" style={{ color: theme.textMuted }}>
                    {formatDaySub(weekDates[0])} – {formatDaySub(weekDates[6])}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                  style={{ background: theme.subtleBg, color: theme.textSecondary }}
                  aria-label="Close weekly review"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Tasks completed', val: `${weeklyStats.doneTasks}/${weeklyStats.totalTasks}` },
                  { label: 'Events scheduled', val: `${weeklyStats.eventsCount}` },
                  { label: 'Habit check-ins', val: `${weeklyStats.habitsHit}` },
                  { label: 'Study hours', val: `${weeklyStats.studyHrs.toFixed(1)}h` },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-2xl p-4"
                    style={{ background: theme.isDark ? 'rgba(255,255,255,0.06)' : '#f5f6fa' }}
                  >
                    <p className="text-[11.5px]" style={{ color: theme.textMuted }}>{s.label}</p>
                    <p className="text-2xl font-semibold tabular-nums mt-1" style={{ color: theme.textPrimary }}>
                      {s.val}
                    </p>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setReviewOpen(false);
                  setActivePage('journal');
                }}
                className="w-full py-2.5 rounded-full text-sm font-medium cursor-pointer"
                style={{ background: '#16181c', color: '#ffffff' }}
              >
                Write weekly reflection in Journal
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
