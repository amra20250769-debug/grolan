import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Droplet,
  Footprints,
  Moon,
  Plane,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Wallet,
} from 'lucide-react';
import { DailyDial } from '../components/DailyDial';
import { RightPanel } from '../components/RightPanel';
import {
  CardDuckGraphic,
  ReadingSproutPeek,
  SleepOrbBadge,
  TripPeekingSun,
} from '../components/illustrations/DashboardMascots';
import { AutumnTimerTree } from '../components/illustrations/AutumnTimerTree';
import { DotMatrix } from '../components/ui/DotMatrix';
import { usePlanner } from '../context/PlannerContext';
import { addDays, getWeekDates } from '../lib/dates';
import { SkyThemeConfig } from '../lib/skyTheme';
import { ASSETS } from '../lib/assets';
import { playChime } from '../lib/sound';
import { MoodType } from '../types/planner';

interface TodayPageProps {
  theme: SkyThemeConfig;
}

const MOOD_LEVELS: { key: MoodType; label: string; hint: string }[] = [
  { key: 'radiant', label: 'Radiant', hint: 'Bright & energized today.' },
  { key: 'calm', label: 'Calm', hint: 'Steady, warm, and present.' },
  { key: 'steady', label: 'Steady', hint: 'Moving at a gentle pace.' },
  { key: 'tired', label: 'Tired', hint: 'Take it slow and rest well.' },
  { key: 'low', label: 'Low', hint: 'Be kind to yourself today.' },
];

const HABIT_RING_COLORS = ['#2ea8e6', '#8b5cf6', '#16a34a', '#ec4899', '#f59e0b', '#64748b'];
const WEEK_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function formatTimer(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (hrs > 0) {
    return `${hrs}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDurationLabel(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.round((seconds % 3600) / 60);
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs} hr${hrs > 1 ? 's' : ''}`;
  return `${mins} minutes`;
}

const TIMER_PRESETS = [
  { label: '15m', sec: 15 * 60 },
  { label: '25m', sec: 25 * 60 },
  { label: '45m', sec: 45 * 60 },
  { label: '1h', sec: 60 * 60 },
  { label: '2h', sec: 120 * 60 },
];

export function TodayPage({ theme }: TodayPageProps) {
  const {
    data,
    dialHour,
    setDialHour,
    todayKey,
    toggleTask,
    addTask,
    toggleHabitDate,
    getHealthLog,
    updateHealthLog,
    incrementWater,
    updateBook,
    setActivePage,
    showToast,
  } = usePlanner();

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [focusDoneCount, setFocusDoneCount] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`grolan-focus-count-${todayKey}`);
      return saved ? Number(saved) : 3;
    } catch {
      return 3;
    }
  });
  const [timerDurationSec, setTimerDurationSec] = useState(25 * 60);
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [customTimerOpen, setCustomTimerOpen] = useState(false);
  const [customHours, setCustomHours] = useState('2');
  const [customMins, setCustomMins] = useState('0');

  const applyTimerDuration = (sec: number) => {
    const safe = Math.max(60, Math.min(12 * 3600, Math.round(sec)));
    setTimerRunning(false);
    setTimerDurationSec(safe);
    setTimerSeconds(safe);
  };

  // Real Focus countdown
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playChime('complete', data.settings.soundEnabled);
          setFocusDoneCount((c) => {
            const next = c + 1;
            try {
              localStorage.setItem(`grolan-focus-count-${todayKey}`, String(next));
            } catch {
              // ignore
            }
            return next;
          });
          showToast('Focus session complete! Nice work.');
          return timerDurationSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerDurationSec, todayKey, showToast, data.settings.soundEnabled]);

  const todayTasks = useMemo(
    () =>
      data.tasks
        .filter((t) => t.date === todayKey)
        .sort((a, b) => a.hour - b.hour),
    [data.tasks, todayKey]
  );

  const todayEvents = useMemo(
    () =>
      data.events
        .filter((e) => e.date === todayKey)
        .sort((a, b) => a.startHour - b.startHour),
    [data.events, todayKey]
  );

  const healthToday = getHealthLog(todayKey);
  const waterGoal = Math.max(1, data.settings.waterGoal || 8);
  const waterPct = Math.min(100, Math.round((healthToday.waterGlasses / waterGoal) * 100));

  const stepsCount = Math.min(18000, Math.round((healthToday.movementMinutes || 36) * 118));
  const stepsPct = Math.min(100, Math.round((stepsCount / 8000) * 100));

  const activeBook = useMemo(
    () => data.books.find((b) => b.status === 'reading') || data.books[0] || null,
    [data.books]
  );
  const bookPct = activeBook
    ? Math.min(100, Math.round((activeBook.pagesRead / Math.max(1, activeBook.totalPages)) * 100))
    : 0;

  // Daily budget calculation
  const dailyBudget = Math.max(20, Math.round((data.settings.monthlyBudget || 1800) / 30));
  const spentToday = useMemo(
    () =>
      data.transactions
        .filter((tx) => tx.type === 'expense' && tx.date === todayKey)
        .reduce((sum, tx) => sum + tx.amount, 0),
    [data.transactions, todayKey]
  );
  const leftToday = Math.max(0, Math.round(dailyBudget - spentToday));

  // Featured trip / upcoming plan
  const featuredPlan = useMemo(
    () =>
      data.plans.find((p) => p.status !== 'completed') ||
      data.plans[0] ||
      null,
    [data.plans]
  );

  // Top counters
  const todoDone = todayTasks.filter((t) => t.completed).length;
  const todoLeft = todayTasks.length - todoDone;
  const blocksLeft = todayEvents.filter((e) => e.startHour + (e.durationHours || 1) > dialHour).length;
  const habitsDoneToday = data.habits.filter((h) => h.completedDates.includes(todayKey)).length;
  const habitsLeft = Math.max(0, data.habits.length - habitsDoneToday);

  // Greeting based on dial hour
  const greetingText = useMemo(() => {
    const h = ((dialHour % 24) + 24) % 24;
    if (h < 12) return 'Good morning,';
    if (h < 17) return 'Good afternoon,';
    if (h < 21) return 'Good evening,';
    return 'Rest well,';
  }, [dialHour]);

  const firstName = useMemo(() => {
    const full = (data.settings.displayName || 'Amra').trim();
    return full.split(/\s+/)[0] || 'Amra';
  }, [data.settings.displayName]);

  // "How full is today?" — 28 half-hour bars from 07:00 to 21:00
  const halfHourBars = useMemo(() => {
    const slots = Array.from({ length: 28 }, (_, i) => 7 + i * 0.5);
    return slots.map((slotStart) => {
      const slotEnd = slotStart + 0.5;
      const busyEvent = todayEvents.some((e) => e.startHour < slotEnd && e.startHour + (e.durationHours || 1) > slotStart);
      const busyTask = todayTasks.some((t) => t.hour < slotEnd && t.hour + (t.duration || 0.5) > slotStart);
      const isCurrent = dialHour >= slotStart && dialHour < slotEnd;
      return {
        hour: slotStart,
        busy: busyEvent || busyTask,
        isCurrent,
      };
    });
  }, [todayEvents, todayTasks, dialHour]);

  // Week Monday-first dates for Habits matrix
  const weekDatesMonFirst = useMemo(() => {
    const sunFirst = getWeekDates(todayKey);
    return [...sunFirst.slice(1), addDays(sunFirst[0], 7)];
  }, [todayKey]);

  // Sleep 7-day stepped history
  const sleepDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dk = addDays(todayKey, i - 6);
      const existing = data.healthLogs.find((l) => l.date === dk);
      const fallbackPattern = [6.2, 7.0, 7.6, 5.8, 7.3, 6.4, 7.5];
      return {
        dateKey: dk,
        hours: existing?.sleepHours ?? fallbackPattern[i],
        isToday: dk === todayKey,
      };
    });
  }, [data.healthLogs, todayKey]);

  const sleepStatusLabel =
    healthToday.sleepHours >= 8 ? 'Deep' : healthToday.sleepHours >= 7 ? 'Rested' : 'Short';

  const handleAddTask = (e: FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    addTask({
      title: newTaskTitle.trim(),
      date: todayKey,
      hour: Math.min(22, Math.max(8, Math.round(dialHour))),
      duration: 0.75,
      priority: 'medium',
      category: 'personal',
      completed: false,
      notes: '',
    });
    setNewTaskTitle('');
  };

  const handleAddPages = () => {
    if (!activeBook) {
      setActivePage('library');
      return;
    }
    const nextPages = Math.min(activeBook.totalPages, activeBook.pagesRead + 10);
    updateBook(activeBook.id, {
      pagesRead: nextPages,
      status: nextPages >= activeBook.totalPages ? 'finished' : 'reading',
    });
    showToast(`Logged +10 pages in ${activeBook.title}`);
  };

  const handleAddSteps = () => {
    const nextMins = (healthToday.movementMinutes || 0) + 5;
    updateHealthLog(todayKey, { movementMinutes: nextMins });
    showToast('Added +590 steps to today');
  };

  const activeMoodObj = MOOD_LEVELS.find((m) => m.key === healthToday.mood);

  // Build stepped SVG path for Sleep chart
  const sleepChart = useMemo(() => {
    const width = 560;
    const height = 110;
    const stepW = width / sleepDays.length;
    const minH = 4;
    const maxH = 9.5;
    const toY = (h: number) => height - ((Math.max(minH, Math.min(maxH, h)) - minH) / (maxH - minH)) * (height - 16) - 6;

    let stroke = '';
    sleepDays.forEach((d, idx) => {
      const x0 = idx * stepW;
      const x1 = (idx + 1) * stepW;
      const y = toY(d.hours);
      if (idx === 0) stroke += `M ${x0} ${y} L ${x1} ${y}`;
      else stroke += ` L ${x0} ${y} L ${x1} ${y}`;
    });
    const area = `${stroke} L ${width} ${height} L 0 ${height} Z`;
    const todayBarY = toY(sleepDays[sleepDays.length - 1].hours);
    return { width, height, stepW, stroke, area, todayBarY };
  }, [sleepDays]);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* ================================================================= */}
      {/* TOP HERO ROW: Greeting + Counters + How full is today | Sun Dial  */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch pt-1 sm:pt-3">
        {/* Left Column */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-5">
          {/* Greeting + Close the day */}
          <div className="flex items-start justify-between gap-3 pt-1">
            <h1
              className="text-[42px] sm:text-[50px] font-light leading-[1.03] tracking-[-0.035em]"
              style={{ color: theme.textPrimary }}
            >
              {greetingText.split(' ')[0]}
              <br />
              {greetingText.split(' ')[1]}
              <br />
              {firstName}
            </h1>

            <button
              type="button"
              onClick={() => setActivePage('journal')}
              className="mt-2 px-4 py-2 rounded-full text-[13px] font-normal flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-transform hover:scale-105 active:scale-95"
              style={{
                background: theme.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.74)',
                border: `1px solid ${theme.cardBorder}`,
                color: theme.textPrimary,
                boxShadow: '0 8px 20px -14px rgba(32, 42, 68, 0.16)',
              }}
            >
              <Moon className="w-3.5 h-3.5" />
              Close the day
            </button>
          </div>

          {/* 4 Dot-Matrix Counters */}
          <div className="grid grid-cols-4 gap-2 sm:gap-3 pt-1">
            {[
              { value: blocksLeft, label: 'blocks left', highlight: true, onClick: () => setActivePage('calendar') },
              { value: todoLeft, label: 'to do', highlight: false, onClick: () => document.getElementById('todo-card')?.scrollIntoView({ behavior: 'smooth' }) },
              { value: habitsLeft, label: 'habits left', highlight: false, onClick: () => document.getElementById('habits-card')?.scrollIntoView({ behavior: 'smooth' }) },
              { value: focusDoneCount, label: 'focus', highlight: false, onClick: () => document.getElementById('focus-card')?.scrollIntoView({ behavior: 'smooth' }) },
            ].map((stat) => (
              <button
                key={stat.label}
                type="button"
                onClick={stat.onClick}
                className="flex flex-col items-start gap-2.5 text-left cursor-pointer group"
              >
                <div className="transition-transform group-hover:-translate-y-0.5 pl-0.5">
                  <DotMatrix
                    value={stat.value}
                    dotSize={4.2}
                    gap={2.3}
                    color={theme.isDark ? '#f8fafc' : '#18181b'}
                  />
                </div>
                <span
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap"
                  style={{
                    background: stat.highlight
                      ? '#ffe029'
                      : theme.isDark
                        ? 'rgba(255,255,255,0.1)'
                        : 'rgba(255,255,255,0.78)',
                    color: stat.highlight ? '#18181b' : theme.textSecondary,
                  }}
                >
                  {stat.label}
                </span>
              </button>
            ))}
          </div>

          {/* "How full is today?" half-hour bar strip */}
          <section className="grolan-card px-5 py-4">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <h2 className="text-[14.5px] font-medium" style={{ color: theme.textPrimary }}>
                How full is today?
              </h2>
              <span className="text-[11.5px]" style={{ color: theme.textMuted }}>
                Each bar is half an hour
              </span>
            </div>

            <div className="flex items-end justify-between gap-[4px] h-[64px]">
              {halfHourBars.map((bar) => (
                <button
                  key={bar.hour}
                  type="button"
                  onClick={() => setDialHour(bar.hour)}
                  title={`${Math.floor(bar.hour)}:${bar.hour % 1 ? '30' : '00'}`}
                  aria-label={`Jump dial to ${Math.floor(bar.hour)}:${bar.hour % 1 ? '30' : '00'}`}
                  className="relative flex-1 flex items-end justify-center h-full cursor-pointer group"
                >
                  <span
                    className="w-full max-w-[9px] rounded-full transition-all duration-200 group-hover:opacity-90 flex flex-col items-center pt-1.5"
                    style={{
                      height: bar.isCurrent ? '96%' : bar.busy ? '78%' : '14%',
                      background: bar.isCurrent
                        ? '#ffe029'
                        : bar.busy
                          ? theme.isDark
                            ? 'rgba(220,228,248,0.45)'
                            : '#c7ccd8'
                          : theme.isDark
                            ? 'rgba(255,255,255,0.16)'
                            : '#d5d9e2',
                      boxShadow: bar.isCurrent ? '0 4px 12px -2px rgba(245, 200, 20, 0.6)' : undefined,
                    }}
                  >
                    {bar.isCurrent && (
                      <svg viewBox="0 0 12 10" className="w-2.5 h-2 shrink-0" aria-hidden="true">
                        <circle cx="3.2" cy="3.5" r="1.2" fill="#2c2419" />
                        <circle cx="8.8" cy="3.5" r="1.2" fill="#2c2419" />
                        <path d="M 3.5 6.8 Q 6 8.8 8.5 6.8" fill="none" stroke="#2c2419" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                    )}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Hero Sun Dial Card */}
        <section className="lg:col-span-7 grolan-card p-5 sm:p-6 min-h-[420px] flex flex-col">
          <DailyDial
            hour={dialHour}
            onHourChange={setDialHour}
            theme={theme}
            tasks={todayTasks}
            events={todayEvents}
          />
        </section>
      </div>

      {/* ================================================================= */}
      {/* 5-CARD VIBRANT METRIC STRIP: Water | Steps | Reading | Left | Trip*/}
      {/* ================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 items-stretch">
        {/* 1. Water Card (Matte Clay Sky Blue + Duck) */}
        <section
          className="clay-tile clay-matte-blue p-4 overflow-hidden min-h-[168px] flex flex-col justify-between text-white"
        >
          <div className="absolute inset-0 pointer-events-none">
            <CardDuckGraphic waterPct={waterPct} />
          </div>

          <div className="relative z-10 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[14.5px] font-medium">
              <Droplet className="w-4 h-4 stroke-[2]" />
              Water
            </span>
            <button
              type="button"
              onClick={() => {
                incrementWater(todayKey, 1);
                playChime('splash', data.settings.soundEnabled);
              }}
              className="w-8 h-8 rounded-full bg-white text-sky-600 flex items-center justify-center cursor-pointer transition-transform active:scale-90 clay-pill"
              aria-label="Add one glass of water"
            >
              <Plus className="w-4 h-4 stroke-[2.2]" />
            </button>
          </div>

          <div className="relative z-10 flex items-end justify-between mt-10">
            <div className="leading-none">
              <DotMatrix value={healthToday.waterGlasses} dotSize={3} gap={1.5} color="#ffffff" />
              <p className="text-[11px] opacity-90 mt-1 tabular-nums">of {waterGoal} cups</p>
            </div>
          </div>
        </section>

        {/* 2. Steps Card (Matte Clay Green) */}
        <button
          type="button"
          onClick={() => {
            handleAddSteps();
            playChime('clay', data.settings.soundEnabled);
          }}
          className="clay-tile clay-matte-green p-4 overflow-hidden min-h-[168px] flex flex-col justify-between text-left text-white cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <span className="flex items-center gap-1.5 text-[14.5px] font-medium">
              <Footprints className="w-4 h-4 stroke-[2]" />
              Steps
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-white/25 backdrop-blur-sm tabular-nums">
              {stepsPct}%
            </span>
          </div>

          <div className="mt-auto pt-4 flex flex-col gap-1">
            <DotMatrix value={stepsCount} dotSize={3.6} gap={1.8} color="#ffffff" />
            <span className="text-[11px] opacity-85">Tap to add walk</span>
          </div>
        </button>

        {/* 3. Reading Card (White + Cover + Green Sprout) */}
        <section className="grolan-card p-4 min-h-[168px] flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-between gap-1.5">
            <span className="flex items-center gap-1.5 text-[14.5px] font-medium" style={{ color: theme.textPrimary }}>
              <BookOpen className="w-4 h-4 stroke-[1.9]" />
              Reading
            </span>
            <button
              type="button"
              onClick={handleAddPages}
              className="px-2 py-0.5 rounded-full text-[10.5px] font-medium cursor-pointer transition-colors whitespace-nowrap"
              style={{
                background: theme.isDark ? 'rgba(255,255,255,0.12)' : '#f2f4f8',
                color: theme.textSecondary,
              }}
            >
              +10 pages
            </button>
          </div>

          <div className="flex items-end gap-2.5 mt-3">
            <button
              type="button"
              onClick={() => setActivePage('library')}
              className="relative w-[56px] h-[78px] shrink-0 cursor-pointer group"
              title="Open Library"
            >
              <ReadingSproutPeek className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-8 h-5 pointer-events-none" />
              <div className="w-full h-full rounded-lg overflow-hidden shadow-md bg-sky-100">
                <img
                  src={activeBook?.coverUrl || ASSETS.bookCovers[activeBook?.coverKey || 'coastal']}
                  alt={activeBook?.title || 'Current book cover'}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const target = e.currentTarget;
                    const fallback = ASSETS.bookCovers[activeBook?.coverKey || 'coastal'];
                    if (target.src !== window.location.origin + fallback) {
                      target.src = fallback;
                    }
                  }}
                  className="w-full h-full object-cover transition-transform group-hover:scale-105"
                />
              </div>
            </button>

            <div className="min-w-0 flex-1 pb-0.5">
              <DotMatrix
                value={`${bookPct}%`}
                dotSize={3.1}
                gap={1.5}
                color={theme.isDark ? '#f8fafc' : '#18181b'}
              />
              <p
                className="text-[12px] leading-tight mt-1.5 line-clamp-2 font-medium"
                style={{ color: theme.textPrimary }}
              >
                {activeBook ? activeBook.title : 'Pick a book'}
              </p>
            </div>
          </div>
        </section>

        {/* 4. Left today Card (Matte Clay Golden Yellow) */}
        <button
          type="button"
          onClick={() => setActivePage('money')}
          className="clay-tile clay-matte-yellow p-4 overflow-hidden min-h-[168px] flex flex-col justify-between text-left cursor-pointer"
          style={{ color: '#1b1b1e' }}
        >
          <div className="flex items-center justify-between w-full">
            <span className="flex items-center gap-1.5 text-[14.5px] font-medium">
              <Wallet className="w-4 h-4 stroke-[1.9]" />
              Left today
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-black/8 tabular-nums">
              of ${dailyBudget}
            </span>
          </div>

          <div className="mt-auto pt-4 flex flex-col gap-1">
            <DotMatrix value={`$${leftToday}`} dotSize={4} gap={1.9} color="#18181b" />
            <span className="text-[11px] opacity-75">Spent ${spentToday.toFixed(0)} today</span>
          </div>
        </button>

        {/* 5. Trip / Plan Countdown Card (Matte Clay Purple Sunset + Peeking Sun) */}
        <button
          type="button"
          onClick={() => setActivePage('plans')}
          className="clay-tile col-span-2 sm:col-span-1 p-4 overflow-hidden min-h-[168px] flex flex-col justify-between text-left text-white cursor-pointer"
          style={{
            background: 'linear-gradient(150deg, #7c68d8 0%, #a56fbf 54%, #eb995a 100%)',
          }}
        >
          <div className="relative z-10 flex items-center gap-1.5 text-[14.5px] font-medium">
            <Plane className="w-4 h-4 stroke-[1.9]" />
            <span className="truncate">{featuredPlan ? featuredPlan.title : 'Next trip'}</span>
          </div>

          <div className="relative z-10 mt-auto flex items-end justify-between">
            <Plane className="w-4 h-4 opacity-90 -rotate-12 mb-3" />
          </div>

          <div className="absolute -right-5 -bottom-6 w-[112px] h-[112px] pointer-events-none">
            <TripPeekingSun />
          </div>
        </button>
      </div>

      {/* ================================================================= */}
      {/* MIDDLE ROW (Screenshot 2): To do | Focus Timer | Habits Matrix    */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* To do Card */}
        <section id="todo-card" className="lg:col-span-4 grolan-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-[19px] font-normal tracking-tight" style={{ color: theme.textPrimary }}>
              To do
            </h2>
            <span
              className="px-2.5 py-1 rounded-full text-[11px] font-medium tabular-nums"
              style={{
                background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#f2f4f8',
                color: theme.textSecondary,
              }}
            >
              {todoDone} of {todayTasks.length} done
            </span>
          </div>

          <div className="divide-y flex-1" style={{ borderColor: theme.subtleBorder }}>
            {todayTasks.length === 0 ? (
              <p className="text-sm py-8 text-center" style={{ color: theme.textMuted }}>
                All clear for today. Add a task below.
              </p>
            ) : (
              todayTasks.slice(0, 6).map((task) => {
                const isTop = task.priority === 'high';
                return (
                  <div
                    key={task.id}
                    className="py-3 flex items-center gap-3 group"
                    style={{ borderColor: theme.subtleBorder }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                      className="w-5 h-5 rounded-full border-[1.6px] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      style={{
                        borderColor: task.completed ? '#16a34a' : theme.isDark ? 'rgba(255,255,255,0.35)' : '#404552',
                        background: task.completed ? '#16a34a' : 'transparent',
                        color: '#ffffff',
                      }}
                    >
                      {task.completed && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>
                    <span
                      className={`flex-1 text-[14px] truncate ${task.completed ? 'line-through opacity-45' : ''}`}
                      style={{ color: theme.textPrimary }}
                    >
                      {task.title}
                    </span>
                    {isTop && !task.completed ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#ffe029] text-[#18181b] shrink-0">
                        Top
                      </span>
                    ) : (
                      <span className="text-[11.5px] tabular-nums shrink-0" style={{ color: theme.textMuted }}>
                        {task.duration ? `${Math.round(task.duration * 60)}m` : 'Inbox'}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={handleAddTask}
            className="mt-4 flex items-center gap-2 rounded-full pl-4 pr-1.5 py-1.5"
            style={{
              background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#f3f4f7',
            }}
          >
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add a task"
              className="flex-1 bg-transparent text-[13.5px] focus:outline-none min-w-0"
              style={{ color: theme.textPrimary }}
            />
            <button
              type="submit"
              aria-label="Add task"
              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-90 shrink-0"
              style={{
                background: theme.isDark ? '#ffe029' : '#18181b',
                color: theme.isDark ? '#18181b' : '#ffffff',
              }}
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
        </section>

        {/* Focus Timer Card (Matte Clay Purple → Coral → Pink Gradient) */}
        <section
          id="focus-card"
          className="lg:col-span-4 clay-tile p-5 flex flex-col justify-between text-white overflow-hidden"
          style={{
            background:
              'linear-gradient(155deg, #865ae6 0%, #bc60a4 30%, #e67642 66%, #d44679 100%)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[19px] font-normal tracking-tight">Focus</h2>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/22 backdrop-blur-sm tabular-nums">
              {focusDoneCount} of 6 today
            </span>
          </div>

          {/* Preset pills + Custom toggle */}
          <div className="flex flex-wrap items-center justify-center gap-1 mt-2">
            {TIMER_PRESETS.map((p) => {
              const active = timerDurationSec === p.sec && !customTimerOpen;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setCustomTimerOpen(false);
                    applyTimerDuration(p.sec);
                    playChime('clay', data.settings.soundEnabled);
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-all"
                  style={{
                    background: active ? '#ffffff' : 'rgba(255,255,255,0.2)',
                    color: active ? '#18181b' : '#ffffff',
                  }}
                >
                  {p.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setCustomTimerOpen((o) => !o)}
              className="px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer transition-all"
              style={{
                background: customTimerOpen ? '#ffffff' : 'rgba(255,255,255,0.2)',
                color: customTimerOpen ? '#18181b' : '#ffffff',
              }}
            >
              Custom
            </button>
          </div>

          {customTimerOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const h = Math.max(0, Math.min(12, Number(customHours) || 0));
                const m = Math.max(0, Math.min(59, Number(customMins) || 0));
                const total = h * 3600 + m * 60;
                if (total >= 60) {
                  applyTimerDuration(total);
                  playChime('clay', data.settings.soundEnabled);
                  setCustomTimerOpen(false);
                }
              }}
              className="mt-2 rounded-2xl bg-black/20 backdrop-blur-sm px-3 py-2 flex items-center justify-center gap-1.5 text-[11.5px]"
            >
              <input
                type="number"
                min="0"
                max="12"
                value={customHours}
                onChange={(e) => setCustomHours(e.target.value)}
                aria-label="Custom hours"
                className="w-11 rounded-lg px-1.5 py-1 text-center bg-white/90 text-[#18181b] font-semibold tabular-nums outline-none"
              />
              <span>h</span>
              <input
                type="number"
                min="0"
                max="59"
                value={customMins}
                onChange={(e) => setCustomMins(e.target.value)}
                aria-label="Custom minutes"
                className="w-11 rounded-lg px-1.5 py-1 text-center bg-white/90 text-[#18181b] font-semibold tabular-nums outline-none"
              />
              <span>m</span>
              <button
                type="submit"
                className="ml-1 px-2.5 py-1 rounded-lg bg-white text-[#18181b] font-semibold cursor-pointer"
              >
                Set
              </button>
            </form>
          )}

          {/* Radial Tick Ring + Growing Autumn Tree + Dot-Matrix Timer */}
          <div className="relative flex items-center justify-center my-2">
            <svg viewBox="0 0 220 220" className="w-[196px] h-[196px]" aria-hidden="true">
              {Array.from({ length: 48 }, (_, i) => {
                const angle = ((i / 48) * 360 - 90) * (Math.PI / 180);
                const progress = 1 - timerSeconds / Math.max(1, timerDurationSec);
                const active = i / 48 <= progress;
                const r1 = 88;
                const r2 = i % 4 === 0 ? 104 : 98;
                return (
                  <line
                    key={i}
                    x1={110 + Math.cos(angle) * r1}
                    y1={110 + Math.sin(angle) * r1}
                    x2={110 + Math.cos(angle) * r2}
                    y2={110 + Math.sin(angle) * r2}
                    stroke="#ffffff"
                    strokeWidth={active ? 2.6 : 1.5}
                    strokeLinecap="round"
                    opacity={active ? 1 : 0.45}
                  />
                );
              })}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 pointer-events-none">
              <AutumnTimerTree
                progress={1 - timerSeconds / Math.max(1, timerDurationSec)}
                running={timerRunning}
                finished={timerSeconds === 0}
                className="w-[104px] h-[82px] -mb-1"
              />
              <DotMatrix
                value={formatTimer(timerSeconds)}
                dotSize={timerSeconds >= 3600 ? 2.7 : 3.3}
                gap={timerSeconds >= 3600 ? 1.5 : 1.9}
                color="#ffffff"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setTimerRunning((r) => !r);
                playChime('clay', data.settings.soundEnabled);
              }}
              className="flex-1 py-2.5 px-4 rounded-full bg-white text-[#18181b] text-[13.5px] font-medium flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 clay-pill"
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {timerRunning ? 'Pause focus' : `Start ${formatDurationLabel(timerDurationSec)}`}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(timerDurationSec);
                playChime('soft', data.settings.soundEnabled);
              }}
              aria-label="Reset timer"
              className="w-10 h-10 rounded-full bg-white/22 hover:bg-white/30 flex items-center justify-center cursor-pointer transition-colors shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Habits 7-Day Ring Matrix Card */}
        <section id="habits-card" className="lg:col-span-4 grolan-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[19px] font-normal tracking-tight" style={{ color: theme.textPrimary }}>
              Habits
            </h2>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#ffe029] text-[#18181b] tabular-nums">
              {habitsDoneToday} of {data.habits.length} today
            </span>
          </div>

          {/* Weekday Header */}
          <div className="grid grid-cols-[minmax(88px,1fr)_repeat(7,24px)] gap-1 items-center text-[11px] font-medium mb-2" style={{ color: theme.textMuted }}>
            <span />
            {WEEK_LETTERS.map((letter, idx) => (
              <span
                key={idx}
                className="text-center"
                style={{
                  color: weekDatesMonFirst[idx] === todayKey ? theme.textPrimary : theme.textMuted,
                  fontWeight: weekDatesMonFirst[idx] === todayKey ? 700 : 500,
                }}
              >
                {letter}
              </span>
            ))}
          </div>

          <div className="space-y-2.5 flex-1">
            {data.habits.slice(0, 6).map((habit, hIdx) => {
              const color = habit.color || HABIT_RING_COLORS[hIdx % HABIT_RING_COLORS.length];
              return (
                <div
                  key={habit.id}
                  className="grid grid-cols-[minmax(88px,1fr)_repeat(7,24px)] gap-1 items-center"
                >
                  <span className="text-[13px] truncate pr-1" style={{ color: theme.textPrimary }}>
                    {habit.title}
                  </span>
                  {weekDatesMonFirst.map((dk) => {
                    const done = habit.completedDates.includes(dk);
                    return (
                      <button
                        key={dk}
                        type="button"
                        onClick={() => toggleHabitDate(habit.id, dk)}
                        aria-label={`${habit.title} on ${dk}`}
                        className="w-6 h-6 flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
                      >
                        {done ? (
                          <span
                            className="w-5 h-5 rounded-full flex items-center justify-center"
                            style={{ border: `2px solid ${color}` }}
                          >
                            <span className="w-3 h-3 rounded-full" style={{ background: color }} />
                          </span>
                        ) : (
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{
                              background: theme.isDark ? 'rgba(255,255,255,0.22)' : '#c5cbd6',
                            }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* BOTTOM ROW (Screenshot 2): Mood Gradient Slider | Sleep Stepped   */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Mood Card with vertical gradient bar */}
        <section className="lg:col-span-4 grolan-card p-6 flex items-stretch justify-between gap-4 min-h-[210px]">
          <div className="flex flex-col justify-between flex-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[19px] font-normal tracking-tight" style={{ color: theme.textPrimary }}>
                Mood
              </h2>
              <span
                className="px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap"
                style={{
                  background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#f2f4f8',
                  color: theme.textSecondary,
                }}
              >
                {activeMoodObj ? activeMoodObj.label : 'Tap to log'}
              </span>
            </div>

            <div className="mt-auto">
              <p className="text-[28px] font-light leading-tight tracking-tight" style={{ color: theme.textPrimary }}>
                How are you?
              </p>
              <p className="text-[12.5px] mt-1" style={{ color: theme.textMuted }}>
                {activeMoodObj ? activeMoodObj.hint : 'Pick a level on the bar.'}
              </p>
            </div>
          </div>

          {/* Vertical Mood Gradient Slider Bar */}
          <div
            className="w-[54px] shrink-0 rounded-full py-3 px-2 flex flex-col items-center justify-between"
            style={{
              background: 'linear-gradient(180deg, #ff9938 0%, #f76e6c 34%, #d676ab 66%, #7484dc 100%)',
              boxShadow: 'inset 0 2px 6px rgba(255,255,255,0.28)',
            }}
            role="radiogroup"
            aria-label="Mood level"
          >
            {MOOD_LEVELS.map((m) => {
              const active = healthToday.mood === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => updateHealthLog(todayKey, { mood: m.key })}
                  title={m.label}
                  className="w-full py-2 flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
                >
                  <span
                    className="rounded-full transition-all"
                    style={{
                      width: active ? '26px' : '14px',
                      height: active ? '5px' : '2.5px',
                      background: active ? '#ffffff' : 'rgba(255,255,255,0.62)',
                      boxShadow: active ? '0 2px 6px rgba(0,0,0,0.25)' : undefined,
                    }}
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* Sleep Card with Stepped Lavender Area Chart + Cute Sleeping Face */}
        <section className="lg:col-span-8 grolan-card p-6 flex flex-col justify-between overflow-hidden min-h-[210px]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[19px] font-normal tracking-tight mb-3" style={{ color: theme.textPrimary }}>
                Sleep
              </h2>
              <div className="flex items-center gap-3.5">
                <DotMatrix
                  value={healthToday.sleepHours.toFixed(1)}
                  dotSize={4.2}
                  gap={2.2}
                  color={theme.isDark ? '#f8fafc' : '#18181b'}
                />
                <div className="text-[12.5px] leading-tight" style={{ color: theme.textMuted }}>
                  <p>hours</p>
                  <p>last night</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1">
              <button
                type="button"
                onClick={() => {
                  const next = healthToday.sleepHours >= 9 ? 6.5 : healthToday.sleepHours + 0.5;
                  updateHealthLog(todayKey, { sleepHours: next });
                }}
                className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-[#ffe029] text-[#18181b] cursor-pointer"
                title="Click to adjust last night's sleep"
              >
                {sleepStatusLabel}
              </button>
              <SleepOrbBadge className="w-[74px] h-[74px] -mb-2" />
            </div>
          </div>

          {/* 7-Night Stepped Lavender Area Chart */}
          <div className="mt-2 -mx-6 -mb-6 pt-2">
            <svg
              viewBox={`0 0 ${sleepChart.width} ${sleepChart.height}`}
              preserveAspectRatio="none"
              className="w-full h-[96px] block"
              aria-label="7-day sleep chart"
            >
              <defs>
                <linearGradient id="sleep-area-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#8b7cf6" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#8b7cf6" stopOpacity="0.06" />
                </linearGradient>
              </defs>
              {/* Soft highlighted bar behind today's sleep */}
              <rect
                x={sleepChart.width - sleepChart.stepW}
                y={sleepChart.todayBarY}
                width={sleepChart.stepW}
                height={sleepChart.height - sleepChart.todayBarY}
                fill="#8b7cf6"
                opacity="0.22"
              />
              <path d={sleepChart.area} fill="url(#sleep-area-grad)" />
              <path
                d={sleepChart.stroke}
                fill="none"
                stroke="#7c6cf6"
                strokeWidth="2.2"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
        </section>
      </div>

      {/* On narrower screens (< xl), display RightPanel below the main dashboard */}
      <div className="xl:hidden pt-2">
        <RightPanel theme={theme} />
      </div>
    </div>
  );
}
