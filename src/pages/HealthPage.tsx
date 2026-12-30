import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Dumbbell,
  Footprints,
  Droplet,
  Moon,
  RotateCcw,
  Plus,
  Settings2,
  Sun,
  Trash2,
  Sparkles,
  Flame,
  SkipForward,
  X,
} from 'lucide-react';
import {
  CardDuckGraphic,
  HeadbandGymBuddy,
  SleepOrbBadge,
  TinyStepsFace,
} from '../components/illustrations/DashboardMascots';
import { InteractiveBuddy } from '../components/illustrations/InteractiveBuddy';
import { DotMatrix } from '../components/ui/DotMatrix';
import { useAvatar } from '../context/AvatarContext';
import { usePlanner } from '../context/PlannerContext';
import { addDays } from '../lib/dates';
import { playChime } from '../lib/sound';
import { SkyThemeConfig } from '../lib/skyTheme';

interface HealthPageProps {
  theme: SkyThemeConfig;
}

type MuscleGroup = 'chest' | 'shoulders' | 'arms' | 'back' | 'core' | 'legs';

interface ExerciseDef {
  id: string;
  name: string;
  type: 'strength' | 'cardio' | 'mobility' | 'other';
  meta: string;
  sets: number;
  reps?: number;
  weight?: string;
  durationMin?: number;
  notes?: string;
  muscles: MuscleGroup[];
  badgeBg: string;
  badgeText: string;
}

interface WaterBottleSettings {
  capacity: number; // per pour/glass
  unit: 'ml' | 'oz';
  dailyGoal: number; // number of pours/glasses
  style: 'classic' | 'slim' | 'flask';
}

type HabitTrackMode = 'checkbox' | 'switch' | 'button' | 'numeric';
type HabitFrequency = 'daily' | 'weekly';

interface HabitMeta {
  frequency: HabitFrequency;
  mode: HabitTrackMode;
  skippedDates: string[];
  countsByDate: Record<string, number>;
}

const DEFAULT_WATER_SETTINGS: WaterBottleSettings = {
  capacity: 250,
  unit: 'ml',
  dailyGoal: 8,
  style: 'classic',
};

const MUSCLE_OPTIONS: { id: MuscleGroup; label: string }[] = [
  { id: 'chest', label: 'Chest' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'arms', label: 'Arms' },
  { id: 'back', label: 'Back' },
  { id: 'core', label: 'Core' },
  { id: 'legs', label: 'Legs' },
];

const HABIT_COLORS = ['#0ea5e9', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#ef4444'];
const WATER_SETTINGS_KEY = 'grolan-water-settings-v1';
const EXERCISES_KEY = 'grolan-custom-exercises-v1';
const HABIT_META_KEY = 'grolan-habit-meta-v1';

const EXERCISE_BADGES = [
  { bg: '#ffe2e2', text: '#c53030' },
  { bg: '#fef3c7', text: '#b45309' },
  { bg: '#e0f2fe', text: '#0369a1' },
  { bg: '#f3e8ff', text: '#7e22ce' },
  { bg: '#dcfce7', text: '#15803d' },
  { bg: '#ffedd5', text: '#c2410c' },
];

function formatSleepHour(h: number): string {
  const norm = ((h % 24) + 24) % 24;
  const hh = Math.floor(norm);
  const mm = Math.round((norm - hh) * 60) % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function formatDuration(hours: number): string {
  const totalMins = Math.round(Math.max(1, hours) * 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

// Convert arch sleep hour (range 20..34 where 24=00, 34=10:00) to SVG angle (180° left → 0° right)
function sleepHourToPoint(extHour: number, cx = 140, cy = 128, r = 98) {
  const clamped = Math.max(20, Math.min(34, extHour));
  const t = (clamped - 20) / 14; // 0..1
  const rad = Math.PI - t * Math.PI;
  return {
    x: cx + Math.cos(rad) * r,
    y: cy - Math.sin(rad) * r,
  };
}

export function HealthPage({ theme }: HealthPageProps) {
  const {
    data,
    todayKey,
    getHealthLog,
    updateHealthLog,
    incrementWater,
    updateSettings,
    addHabit,
    toggleHabitDate,
    deleteHabit,
    showToast,
  } = usePlanner();
  const { triggerReaction } = useAvatar();

  const [waterSettings, setWaterSettings] = useState<WaterBottleSettings>(() => {
    try {
      const raw = localStorage.getItem(WATER_SETTINGS_KEY);
      if (raw) return { ...DEFAULT_WATER_SETTINGS, ...JSON.parse(raw) };
    } catch {
      // ignore
    }
    return {
      ...DEFAULT_WATER_SETTINGS,
      dailyGoal: Math.max(1, data.settings.waterGoal || 8),
    };
  });
  const [waterEditOpen, setWaterEditOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(WATER_SETTINGS_KEY, JSON.stringify(waterSettings));
    } catch {
      // ignore
    }
  }, [waterSettings]);

  const healthToday = getHealthLog(todayKey);
  const waterGoal = Math.max(1, waterSettings.dailyGoal || data.settings.waterGoal || 8);
  const pourAmount = Math.max(10, waterSettings.capacity || 250);
  const waterLeft = Math.max(0, waterGoal - healthToday.waterGlasses);
  const waterPct = Math.min(100, Math.round((healthToday.waterGlasses / waterGoal) * 100));
  const waterVolume = healthToday.waterGlasses * pourAmount;
  const waterGoalVolume = waterGoal * pourAmount;
  const [bottleShakeTick, setBottleShakeTick] = useState(0);
  const [bottleShaking, setBottleShaking] = useState(false);

  const handleDrinkBottle = () => {
    incrementWater(todayKey, 1);
    playChime('splash', data.settings.soundEnabled);
    triggerReaction('sip', `Stay hydrated! +${pourAmount} ${waterSettings.unit} logged`);
    setBottleShakeTick((t) => t + 1);
    setBottleShaking(true);
    window.setTimeout(() => setBottleShaking(false), 560);
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const stepsCount = Math.min(30000, Math.round((healthToday.movementMinutes || 0) * 118));
  const stepsPct = Math.min(100, Math.round((stepsCount / 8000) * 100));
  const remainingSteps = Math.max(0, 8000 - stepsCount);
  const toLighthouse = Math.max(0, 6000 - stepsCount);

  // Custom Exercises state (clean slate, user creates their own)
  const [exercises, setExercises] = useState<ExerciseDef[]>(() => {
    try {
      const raw = localStorage.getItem(EXERCISES_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [];
  });
  const [exFormOpen, setExFormOpen] = useState(false);
  const [exName, setExName] = useState('');
  const [exType, setExType] = useState<ExerciseDef['type']>('strength');
  const [exSets, setExSets] = useState('3');
  const [exReps, setExReps] = useState('12');
  const [exWeight, setExWeight] = useState('');
  const [exDuration, setExDuration] = useState('');
  const [exNotes, setExNotes] = useState('');
  const [exMuscles, setExMuscles] = useState<MuscleGroup[]>(['core']);

  useEffect(() => {
    try {
      localStorage.setItem(EXERCISES_KEY, JSON.stringify(exercises));
    } catch {
      // ignore
    }
  }, [exercises]);

  const totalSets = Math.max(0, exercises.reduce((sum, ex) => sum + ex.sets, 0));

  // Gym state (persisted per day in localStorage, clean slate)
  const [doneSets, setDoneSets] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(`grolan-gym-${todayKey}`);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {};
  });

  const [restSeconds, setRestSeconds] = useState<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(`grolan-gym-${todayKey}`, JSON.stringify(doneSets));
    } catch {
      // ignore
    }
  }, [doneSets, todayKey]);

  useEffect(() => {
    if (restSeconds <= 0) return;
    const t = window.setInterval(() => {
      setRestSeconds((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [restSeconds]);

  const completedSetsCount = useMemo(
    () =>
      exercises.reduce((sum, ex) => {
        let count = 0;
        for (let i = 1; i <= ex.sets; i++) {
          if (doneSets[`${ex.id}-${i}`]) count++;
        }
        return sum + count;
      }, 0),
    [exercises, doneSets]
  );

  const activeMuscles = useMemo(() => {
    const map: Record<string, boolean> = {};
    exercises.forEach((ex) => {
      for (let i = 1; i <= ex.sets; i++) {
        if (doneSets[`${ex.id}-${i}`]) {
          ex.muscles.forEach((m) => (map[m] = true));
        }
      }
    });
    return map;
  }, [exercises, doneSets]);

  const toggleSet = (exId: string, setNum: number) => {
    const key = `${exId}-${setNum}`;
    setDoneSets((prev) => {
      const next = !prev[key];
      if (next) setRestSeconds(60);
      return { ...prev, [key]: next };
    });
  };

  const handleAddExercise = () => {
    const name = exName.trim();
    if (!name) return;
    const setsNum = Math.max(1, Math.min(10, parseInt(exSets, 10) || 1));
    const badge = EXERCISE_BADGES[exercises.length % EXERCISE_BADGES.length];
    const parts: string[] = [exType];
    if (exReps.trim()) parts.push(`${setsNum} × ${exReps.trim()} reps`);
    if (exWeight.trim()) parts.push(exWeight.trim());
    if (exDuration.trim()) parts.push(`${exDuration.trim()} min`);
    const nextEx: ExerciseDef = {
      id: `ex-${Date.now()}`,
      name,
      type: exType,
      meta: parts.join(' · '),
      sets: setsNum,
      reps: parseInt(exReps, 10) || undefined,
      weight: exWeight.trim() || undefined,
      durationMin: parseInt(exDuration, 10) || undefined,
      notes: exNotes.trim() || undefined,
      muscles: exMuscles.length > 0 ? exMuscles : ['core'],
      badgeBg: badge.bg,
      badgeText: badge.text,
    };
    setExercises((prev) => [...prev, nextEx]);
    setExName('');
    setExWeight('');
    setExDuration('');
    setExNotes('');
    setExFormOpen(false);
    showToast(`Added exercise "${name}"`);
  };

  const handleDeleteExercise = (id: string) => {
    setExercises((prev) => prev.filter((e) => e.id !== id));
    showToast('Exercise removed');
  };

  // Interactive Sleep Arch Dial state (bedtime 20..27, wake 28..34)
  const [bedHourExt, setBedHourExt] = useState(23.25); // 23:15
  const [wakeHourExt, setWakeHourExt] = useState(30.75); // 06:45
  const sleepSvgRef = useRef<SVGSVGElement | null>(null);
  const draggingSleepRef = useRef<'none' | 'bed' | 'wake'>('none');

  const plannedSleepHours = Math.max(2, Math.min(12, wakeHourExt - bedHourExt));
  const sleepOnTarget = plannedSleepHours >= 7;

  const updateSleepHandle = useCallback(
    (clientX: number, clientY: number) => {
      const svg = sleepSvgRef.current;
      if (!svg || draggingSleepRef.current === 'none') return;
      const rect = svg.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * 280;
      const y = ((clientY - rect.top) / rect.height) * 145;
      const dx = x - 140;
      const dy = 128 - y;
      let angle = Math.atan2(dy, dx); // 0..PI for upper semicircle
      if (angle < 0) angle = dx < 0 ? Math.PI : 0;
      const t = (Math.PI - angle) / Math.PI;
      const raw = 20 + t * 14;
      const snapped = Math.round(raw * 4) / 4;
      if (draggingSleepRef.current === 'bed') {
        setBedHourExt(Math.max(20, Math.min(wakeHourExt - 4, snapped)));
      } else {
        setWakeHourExt(Math.min(34, Math.max(bedHourExt + 4, snapped)));
      }
    },
    [bedHourExt, wakeHourExt]
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => updateSleepHandle(e.clientX, e.clientY);
    const onUp = () => {
      if (draggingSleepRef.current !== 'none') {
        draggingSleepRef.current = 'none';
        updateHealthLog(todayKey, { sleepHours: Math.round((wakeHourExt - bedHourExt) * 2) / 2 });
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [updateSleepHandle, wakeHourExt, bedHourExt, todayKey, updateHealthLog]);

  // Habits Hub metadata (frequency, preferred tracking style, skipped days, numeric counters)
  const [habitMeta, setHabitMeta] = useState<Record<string, HabitMeta>>(() => {
    try {
      const raw = localStorage.getItem(HABIT_META_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {};
  });
  const [newHabitOpen, setNewHabitOpen] = useState(false);
  const [habitTitle, setHabitTitle] = useState('');
  const [habitTarget, setHabitTarget] = useState('1');
  const [habitUnit, setHabitUnit] = useState('times');
  const [habitFreq, setHabitFreq] = useState<HabitFrequency>('daily');
  const [habitMode, setHabitMode] = useState<HabitTrackMode>('checkbox');
  const [habitColor, setHabitColor] = useState(HABIT_COLORS[0]);

  useEffect(() => {
    try {
      localStorage.setItem(HABIT_META_KEY, JSON.stringify(habitMeta));
    } catch {
      // ignore
    }
  }, [habitMeta]);

  const getMetaFor = (id: string): HabitMeta =>
    habitMeta[id] || { frequency: 'daily', mode: 'checkbox', skippedDates: [], countsByDate: {} };

  const handleCreateHabit = () => {
    const title = habitTitle.trim();
    if (!title) return;
    const targetNum = Math.max(1, parseInt(habitTarget, 10) || 1);
    const idBefore = new Set(data.habits.map((h) => h.id));
    addHabit({
      title,
      target: targetNum,
      unit: habitUnit.trim() || 'times',
      color: habitColor,
      completedDates: [],
    });
    // Store preferred tracking metadata on next render via title/pending map
    try {
      const pendingRaw = localStorage.getItem('grolan-habit-pending-meta');
      const pending = pendingRaw ? JSON.parse(pendingRaw) : {};
      pending[title.toLowerCase()] = {
        frequency: habitFreq,
        mode: habitMode,
        skippedDates: [],
        countsByDate: {},
      };
      localStorage.setItem('grolan-habit-pending-meta', JSON.stringify(pending));
    } catch {
      // ignore
    }
    void idBefore;
    setHabitTitle('');
    setHabitTarget('1');
    setNewHabitOpen(false);
    showToast(`Added habit "${title}"`);
  };

  useEffect(() => {
    try {
      const pendingRaw = localStorage.getItem('grolan-habit-pending-meta');
      if (!pendingRaw) return;
      const pending = JSON.parse(pendingRaw) as Record<string, HabitMeta>;
      let changed = false;
      const next = { ...habitMeta };
      data.habits.forEach((h) => {
        const key = h.title.toLowerCase();
        if (pending[key] && !next[h.id]) {
          next[h.id] = pending[key];
          delete pending[key];
          changed = true;
        }
      });
      if (changed) {
        setHabitMeta(next);
        localStorage.setItem('grolan-habit-pending-meta', JSON.stringify(pending));
      }
    } catch {
      // ignore
    }
  }, [data.habits, habitMeta]);

  const toggleSkipHabit = (id: string) => {
    setHabitMeta((prev) => {
      const cur = prev[id] || { frequency: 'daily', mode: 'checkbox', skippedDates: [], countsByDate: {} };
      const skipped = cur.skippedDates.includes(todayKey)
        ? cur.skippedDates.filter((d) => d !== todayKey)
        : [...cur.skippedDates, todayKey];
      return { ...prev, [id]: { ...cur, skippedDates: skipped } };
    });
  };

  const bumpHabitNumeric = (id: string, delta: number, target: number, alreadyDone: boolean) => {
    setHabitMeta((prev) => {
      const cur = prev[id] || { frequency: 'daily', mode: 'numeric', skippedDates: [], countsByDate: {} };
      const val = Math.max(0, (cur.countsByDate[todayKey] || 0) + delta);
      if (val >= target && !alreadyDone) {
        toggleHabitDate(id, todayKey);
      } else if (val < target && alreadyDone) {
        toggleHabitDate(id, todayKey);
      }
      return { ...prev, [id]: { ...cur, countsByDate: { ...cur.countsByDate, [todayKey]: val } } };
    });
  };

  const updateHabitMode = (id: string, mode: HabitTrackMode) => {
    setHabitMeta((prev) => {
      const cur = prev[id] || { frequency: 'daily', mode, skippedDates: [], countsByDate: {} };
      return { ...prev, [id]: { ...cur, mode } };
    });
  };

  const computeHabitStreak = (completedDates: string[], skippedDates: string[]) => {
    let streak = 0;
    for (let i = 0; i < 365; i++) {
      const dk = addDays(todayKey, -i);
      if (completedDates.includes(dk)) {
        streak++;
      } else if (skippedDates.includes(dk)) {
        continue;
      } else if (i === 0) {
        continue;
      } else {
        break;
      }
    }
    return streak;
  };

  // 7-day steps history (real logged healthLogs only)
  const weekSteps = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dk = addDays(todayKey, i - 6);
      const dt = new Date(Number(dk.slice(0, 4)), Number(dk.slice(5, 7)) - 1, Number(dk.slice(8, 10)));
      const short = dt.toLocaleDateString('en-US', { weekday: 'short' });
      const log = data.healthLogs.find((l) => l.date === dk);
      const val = i === 6 ? stepsCount : Math.round((log?.movementMinutes || 0) * 118);
      return { dateKey: dk, short, letter: short[0], val, isToday: i === 6 };
    });
  }, [todayKey, stepsCount, data.healthLogs]);

  // 7-night sleep constellation points (real logged healthLogs only)
  const weekSleep = useMemo(() => {
    const items = Array.from({ length: 7 }, (_, i) => {
      const dk = addDays(todayKey, i - 6);
      const log = data.healthLogs.find((l) => l.date === dk);
      const h = i === 6 ? (log?.sleepHours ?? plannedSleepHours) : (log?.sleepHours ?? 0);
      return { dk, hours: h };
    });
    const logged = items.filter((it) => it.hours > 0);
    const avg = logged.length > 0 ? logged.reduce((sum, it) => sum + it.hours, 0) / logged.length : 0;
    const good = logged.filter((it) => it.hours >= 7).length;
    return { items, avg, good };
  }, [todayKey, data.healthLogs, plannedSleepHours]);

  // Sleep arch SVG paths
  const bedPt = sleepHourToPoint(bedHourExt);
  const wakePt = sleepHourToPoint(wakeHourExt);
  const activeArcPath = `M ${bedPt.x} ${bedPt.y} A 98 98 0 0 1 ${wakePt.x} ${wakePt.y}`;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* ================================================================= */}
      {/* HEADER: Look after you, today + Headband Buddy                    */}
      {/* ================================================================= */}
      <div className="pt-1">
        <div className="flex items-center gap-3">
          <h1
            className="text-[40px] sm:text-[48px] font-light leading-[1.04] tracking-[-0.035em]"
            style={{ color: theme.textPrimary }}
          >
            Look after you, today
          </h1>
          <InteractiveBuddy messages={['Let’s move!', 'Hydrate!', 'Strong day!', 'Nice set!']}>
            <HeadbandGymBuddy className="w-12 h-12 shrink-0 -mb-1" />
          </InteractiveBuddy>
        </div>
        <p className="text-[14px] mt-1.5" style={{ color: theme.textSecondary }}>
          Water, workouts, walks, restful sleep, and the habits that stick.
        </p>
      </div>

      {/* ================================================================= */}
      {/* 4 MATTE CLAY METRIC TILES: Water | Steps | Gym | Sleep            */}
      {/* ================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 items-stretch">
        {/* 1. Water */}
        <section
          onClick={() => scrollToSection('water-section')}
          className="clay-tile clay-matte-blue p-4 overflow-hidden min-h-[176px] flex flex-col justify-between text-white cursor-pointer transition-transform hover:-translate-y-0.5"
        >
          <div className="absolute inset-0 pointer-events-none">
            <CardDuckGraphic waterPct={waterPct} />
          </div>
          <div className="relative z-10 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[14.5px] font-medium">
              <Droplet className="w-4 h-4" />
              Water
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleDrinkBottle();
              }}
              className="w-8 h-8 rounded-full bg-white text-sky-600 flex items-center justify-center cursor-pointer transition-transform active:scale-90 clay-pill"
              aria-label="Add one glass of water"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="relative z-10 mt-auto pt-4">
            <div className="flex items-end gap-2">
              <DotMatrix value={healthToday.waterGlasses} dotSize={3.6} gap={1.8} color="#ffffff" />
              <div className="text-[11px] leading-tight pb-0.5 opacity-95">
                <p>of {waterGoal}</p>
                <p>pours</p>
              </div>
            </div>
            <p className="text-[11px] font-medium mt-2 opacity-90 tabular-nums">
              {waterLeft > 0 ? `${waterVolume} / ${waterGoalVolume} ${waterSettings.unit}` : 'Daily goal reached!'}
            </p>
          </div>
        </section>

        {/* 2. Steps */}
        <section
          onClick={() => scrollToSection('steps-section')}
          className="clay-tile clay-matte-green p-4 overflow-hidden min-h-[176px] flex flex-col justify-between text-white cursor-pointer transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[14.5px] font-medium">
              <Footprints className="w-4 h-4" />
              Steps
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-white/25 tabular-nums">
              {stepsPct}%
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 my-1">
            <DotMatrix value={stepsCount} dotSize={3.2} gap={1.5} color="#ffffff" />
            <TinyStepsFace className="w-8 h-8 shrink-0" />
          </div>

          <div className="grid grid-cols-7 gap-1.5 items-end h-11">
            {weekSteps.map((d) => {
              const hPct = Math.max(12, Math.min(100, Math.round((d.val / 8000) * 100)));
              return (
                <div key={d.dateKey} className="flex flex-col items-center gap-1 h-full justify-end">
                  <span
                    className="w-full rounded-md"
                    style={{
                      height: `${hPct}%`,
                      background: d.isToday ? '#ffffff' : 'rgba(255,255,255,0.42)',
                    }}
                  />
                  <span className="text-[9.5px] font-medium opacity-90">{d.letter}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. Gym */}
        <section
          onClick={() => scrollToSection('gym-section')}
          className="clay-tile clay-matte-orange p-4 overflow-hidden min-h-[176px] flex flex-col justify-between text-white cursor-pointer transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="flex items-center gap-1.5 text-[14.5px] font-medium shrink-0">
              <Dumbbell className="w-4 h-4" />
              Gym
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/22 truncate">
              {exercises.length} exercises
            </span>
          </div>

          <div className="flex items-end justify-between gap-1 my-1">
            <div className="flex items-end gap-2">
              <DotMatrix value={completedSetsCount} dotSize={3.4} gap={1.7} color="#ffffff" />
              <div className="text-[11px] leading-tight pb-0.5 opacity-95">
                <p>of {totalSets}</p>
                <p>sets</p>
              </div>
            </div>
            <HeadbandGymBuddy lifting className="w-12 h-11 shrink-0 -mb-1" />
          </div>

          <div
            className="grid gap-[3px] pt-1"
            style={{ gridTemplateColumns: `repeat(${Math.max(1, totalSets)}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: Math.max(1, totalSets) }, (_, i) => (
              <span
                key={i}
                className="h-4 rounded-[3px] transition-colors"
                style={{
                  background: totalSets > 0 && i < completedSetsCount ? '#ffffff' : 'rgba(255,255,255,0.28)',
                }}
              />
            ))}
          </div>
        </section>

        {/* 4. Sleep */}
        <section
          onClick={() => scrollToSection('sleep-section')}
          className="clay-tile clay-matte-purple p-4 overflow-hidden min-h-[176px] flex flex-col justify-between text-white cursor-pointer transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[14.5px] font-medium">
              <Moon className="w-4 h-4" />
              Sleep
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-medium bg-white/22">
              {sleepOnTarget ? 'Rested' : 'Light'}
            </span>
          </div>

          <div className="absolute right-2 top-11 pointer-events-none">
            <SleepOrbBadge className="w-16 h-16" />
          </div>

          <div className="relative z-10 mt-auto pt-4 flex items-end gap-2">
            <DotMatrix value={plannedSleepHours.toFixed(1)} dotSize={3.4} gap={1.6} color="#ffffff" />
            <div className="text-[11px] leading-tight pb-0.5 opacity-95">
              <p>hours</p>
              <p>planned</p>
            </div>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* SECOND ROW: Reusable Water Bottle | Gym Workout + Body Muscle Map */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Water Bottle Card */}
        <section id="water-section" className="lg:col-span-4 grolan-card p-5 flex flex-col justify-between min-h-[340px] scroll-mt-20">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-normal flex items-center gap-1.5" style={{ color: theme.textPrimary }}>
                <Droplet className="w-4 h-4 text-sky-500" />
                Water
              </h2>
              <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
                {waterVolume} / {waterGoalVolume} {waterSettings.unit} · {healthToday.waterGlasses} of {waterGoal} pours
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setWaterEditOpen((v) => !v)}
                className="p-1.5 rounded-full cursor-pointer"
                style={{
                  background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#f3f5f8',
                  color: theme.textPrimary,
                }}
                aria-label="Customize water bottle"
                title="Customize bottle & daily goal"
              >
                <Settings2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  incrementWater(todayKey, -1);
                  playChime('soft', data.settings.soundEnabled);
                }}
                disabled={healthToday.waterGlasses <= 0}
                className="px-3 py-1.5 rounded-full text-[12px] font-medium flex items-center gap-1 cursor-pointer disabled:opacity-35 clay-pill"
                style={{
                  background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#f3f5f8',
                  color: theme.textPrimary,
                }}
              >
                <RotateCcw className="w-3 h-3" />
                Undo
              </button>
            </div>
          </div>

          {waterEditOpen && (
            <div
              className="mt-2 p-3 rounded-2xl grid grid-cols-2 gap-2 text-[11.5px]"
              style={{ background: theme.isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9' }}
            >
              <label className="space-y-1">
                <span style={{ color: theme.textMuted }}>Pour size</span>
                <input
                  type="number"
                  min={10}
                  max={2000}
                  value={waterSettings.capacity}
                  onChange={(e) => setWaterSettings((s) => ({ ...s, capacity: Math.max(10, Number(e.target.value) || 250) }))}
                  className="sunny-input w-full rounded-lg px-2 py-1 text-xs"
                />
              </label>
              <label className="space-y-1">
                <span style={{ color: theme.textMuted }}>Unit</span>
                <select
                  value={waterSettings.unit}
                  onChange={(e) => setWaterSettings((s) => ({ ...s, unit: e.target.value as 'ml' | 'oz' }))}
                  className="sunny-input w-full rounded-lg px-2 py-1 text-xs"
                >
                  <option value="ml">ml</option>
                  <option value="oz">oz</option>
                </select>
              </label>
              <label className="space-y-1">
                <span style={{ color: theme.textMuted }}>Daily goal (pours)</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={waterSettings.dailyGoal}
                  onChange={(e) => {
                    const g = Math.max(1, Math.min(30, Number(e.target.value) || 8));
                    setWaterSettings((s) => ({ ...s, dailyGoal: g }));
                    updateSettings({ waterGoal: g });
                  }}
                  className="sunny-input w-full rounded-lg px-2 py-1 text-xs"
                />
              </label>
              <label className="space-y-1">
                <span style={{ color: theme.textMuted }}>Bottle style</span>
                <select
                  value={waterSettings.style}
                  onChange={(e) => setWaterSettings((s) => ({ ...s, style: e.target.value as WaterBottleSettings['style'] }))}
                  className="sunny-input w-full rounded-lg px-2 py-1 text-xs"
                >
                  <option value="classic">Classic</option>
                  <option value="slim">Slim</option>
                  <option value="flask">Wide flask</option>
                </select>
              </label>
            </div>
          )}

          {/* Interactive Water Bottle (reacts visually to style, size, unit & goal) */}
          <button
            type="button"
            onClick={handleDrinkBottle}
            className="relative mx-auto my-2 flex flex-col items-center cursor-pointer group focus-visible:outline-2 rounded-3xl"
            aria-label="Tap bottle to drink one glass of water"
          >
            <span className="mb-2 px-3 py-1 rounded-full text-[11.5px] font-medium bg-[#0e74c8] text-white clay-pill">
              {waterLeft > 0 ? `Tap to pour +${pourAmount} ${waterSettings.unit}` : 'Hydrated!'}
            </span>
            {(() => {
              const isSlim = waterSettings.style === 'slim';
              const isFlask = waterSettings.style === 'flask';
              const bx = isSlim ? 32 : isFlask ? 10 : 20;
              const bw = isSlim ? 66 : isFlask ? 110 : 90;
              const brx = isSlim ? 26 : isFlask ? 36 : 22;
              const by = isFlask ? 56 : 42;
              const bh = isFlask ? 154 : 168;
              const fillTop = by + bh - (waterPct / 100) * (bh - 8);
              const capColor = isSlim ? '#0ea5e9' : isFlask ? '#0f766e' : '#2563eb';
              const neckColor = isSlim ? '#bae6fd' : isFlask ? '#99f6e4' : '#93c5fd';
              const gradTop = isSlim ? '#67e8f9' : isFlask ? '#5eead4' : '#72c7ff';
              const gradMid = isSlim ? '#06b6d4' : isFlask ? '#14b8a6' : '#3b94f6';
              const gradBot = isSlim ? '#0e7490' : isFlask ? '#0f766e' : '#1e56cc';
              const capW = isSlim ? 36 : isFlask ? 46 : 50;
              const capX = 65 - capW / 2;
              return (
                <svg
                  key={`${bottleShakeTick}-${waterSettings.style}`}
                  viewBox="0 0 130 220"
                  className={`w-[124px] h-[208px] transition-transform group-hover:scale-[1.03] group-active:scale-95 ${bottleShaking ? 'animate-bottle-shake' : ''}`}
                >
                  <defs>
                    <clipPath id={`bottle-clip-${waterSettings.style}`}>
                      <rect x={bx} y={by} width={bw} height={bh} rx={brx} />
                    </clipPath>
                    <linearGradient id={`bottle-water-${waterSettings.style}`} x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor={gradTop} />
                      <stop offset="55%" stopColor={gradMid} />
                      <stop offset="100%" stopColor={gradBot} />
                    </linearGradient>
                  </defs>
                  {/* Cap & Neck */}
                  <rect x={capX} y={isFlask ? 16 : 6} width={capW} height={isFlask ? 22 : 22} rx="6" fill={capColor} />
                  <rect x={capX - 6} y={isFlask ? 38 : 28} width={capW + 12} height={isFlask ? 18 : 14} rx="5" fill={neckColor} />
                  {/* Bottle shell */}
                  <rect
                    x={bx}
                    y={by}
                    width={bw}
                    height={bh}
                    rx={brx}
                    fill={theme.isDark ? 'rgba(255,255,255,0.06)' : '#f5f9ff'}
                    stroke={theme.isDark ? 'rgba(147,197,253,0.45)' : isFlask ? '#99d5cf' : '#c7d5e8'}
                    strokeWidth="3.5"
                  />
                  {/* Water fill */}
                  <g clipPath={`url(#bottle-clip-${waterSettings.style})`}>
                    <rect
                      x={bx - 4}
                      y={fillTop}
                      width={bw + 8}
                      height={bh + 12}
                      fill={`url(#bottle-water-${waterSettings.style})`}
                      style={{ transition: 'y 420ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                    />
                    <path
                      d={`M ${bx - 4} ${fillTop} Q 45 ${fillTop - 6} 65 ${fillTop} T ${bx + bw + 4} ${fillTop} L ${bx + bw + 4} 220 L ${bx - 4} 220 Z`}
                      fill="#ffffff"
                      opacity="0.32"
                    />
                    {bottleShakeTick > 0 && waterPct > 0 && (
                      <g>
                        <circle cx={65 - 12} cy={fillTop + 34} r="4" fill="#ffffff" opacity="0.65" className="animate-bob" style={{ animationDuration: '0.9s' }} />
                        <circle cx={65 + 10} cy={fillTop + 52} r="5" fill="#ffffff" opacity="0.55" className="animate-bob" style={{ animationDuration: '1.1s' }} />
                        <circle cx={65} cy={fillTop + 22} r="3" fill="#ffffff" opacity="0.7" className="animate-bob" style={{ animationDuration: '0.75s' }} />
                      </g>
                    )}
                    {/* Graduation lines matching dailyGoal */}
                    {Array.from({ length: Math.min(18, Math.max(0, waterGoal - 1)) }, (_, idx) => {
                      const totalTicks = Math.min(18, waterGoal);
                      const y = by + bh - ((idx + 1) / totalTicks) * (bh - 10);
                      return (
                        <line
                          key={idx}
                          x1={bx + 7}
                          y1={y}
                          x2={bx + 20}
                          y2={y}
                          stroke="rgba(255,255,255,0.72)"
                          strokeWidth="1.5"
                        />
                      );
                    })}
                  </g>
                  {/* Crisp volume badge centered on bottle */}
                  <g transform={`translate(65, ${isFlask ? 138 : 132})`}>
                    <rect x="-36" y="-17" width="72" height="34" rx="10" fill="rgba(255,255,255,0.9)" />
                    <text x="0" y="-1" textAnchor="middle" className="text-[11px] font-bold tabular-nums" fill="#0f172a">
                      {waterVolume} {waterSettings.unit}
                    </text>
                    <text x="0" y="11" textAnchor="middle" className="text-[8px] font-medium tabular-nums" fill="#475569">
                      {waterPct}% · {waterSettings.style}
                    </text>
                  </g>
                  {/* Glass reflection */}
                  <rect x={bx + 9} y={by + 12} width="7" height={bh - 28} rx="4" fill="#ffffff" opacity="0.28" />
                </svg>
              );
            })()}
          </button>
        </section>

        {/* Gym Workout Card + THIS WEEK Muscle Map */}
        <section id="gym-section" className="lg:col-span-8 grolan-card p-5 sm:p-6 flex flex-col gap-4 scroll-mt-20">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-normal flex items-center gap-1.5" style={{ color: theme.textPrimary }}>
                <Dumbbell className="w-4 h-4 text-rose-500" />
                Gym &amp; Workouts
              </h2>
              <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
                {exercises.length === 0 ? 'Add your first custom exercise' : `${exercises.length} exercises · ${completedSetsCount} of ${totalSets} sets done`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setExFormOpen((v) => !v)}
                className="px-3 py-1.5 rounded-full text-[11.5px] font-medium flex items-center gap-1 cursor-pointer bg-[#18181b] text-white"
              >
                <Plus className="w-3.5 h-3.5" /> Add exercise
              </button>
              <span
                className="px-3 py-1.5 rounded-full text-[11.5px] font-medium tabular-nums"
                style={{
                  background: restSeconds > 0 ? '#ffe029' : theme.isDark ? 'rgba(255,255,255,0.1)' : '#f2f4f8',
                  color: restSeconds > 0 ? '#18181b' : theme.textSecondary,
                }}
              >
                {restSeconds > 0 ? `Rest: ${restSeconds}s left` : '60 s rest after set'}
              </span>
            </div>
          </div>

          {exFormOpen && (
            <div
              className="p-3.5 rounded-2xl space-y-2.5 text-[12px]"
              style={{ background: theme.isDark ? 'rgba(255,255,255,0.05)' : '#f6f7fb' }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={exName}
                  onChange={(e) => setExName(e.target.value)}
                  placeholder="Exercise name (e.g. Push-ups)"
                  className="sunny-input rounded-xl px-3 py-2 text-xs sm:col-span-2"
                />
                <select
                  value={exType}
                  onChange={(e) => setExType(e.target.value as ExerciseDef['type'])}
                  className="sunny-input rounded-xl px-3 py-2 text-xs"
                >
                  <option value="strength">Strength</option>
                  <option value="cardio">Cardio</option>
                  <option value="mobility">Mobility</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input type="number" min={1} max={10} value={exSets} onChange={(e) => setExSets(e.target.value)} placeholder="Sets" className="sunny-input rounded-xl px-3 py-1.5 text-xs" />
                <input type="text" value={exReps} onChange={(e) => setExReps(e.target.value)} placeholder="Reps" className="sunny-input rounded-xl px-3 py-1.5 text-xs" />
                <input type="text" value={exWeight} onChange={(e) => setExWeight(e.target.value)} placeholder="Weight (optional)" className="sunny-input rounded-xl px-3 py-1.5 text-xs" />
                <input type="text" value={exDuration} onChange={(e) => setExDuration(e.target.value)} placeholder="Min (optional)" className="sunny-input rounded-xl px-3 py-1.5 text-xs" />
              </div>
              <input type="text" value={exNotes} onChange={(e) => setExNotes(e.target.value)} placeholder="Notes (optional)" className="sunny-input w-full rounded-xl px-3 py-1.5 text-xs" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {MUSCLE_OPTIONS.map((m) => {
                    const active = exMuscles.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          setExMuscles((prev) =>
                            prev.includes(m.id) ? prev.filter((x) => x !== m.id) : [...prev, m.id]
                          )
                        }
                        className="px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer"
                        style={
                          active
                            ? { background: '#18181b', color: '#fff' }
                            : { background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#e5e7eb', color: theme.textSecondary }
                        }
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => setExFormOpen(false)} className="px-3 py-1.5 rounded-full text-xs cursor-pointer" style={{ color: theme.textMuted }}>
                    Cancel
                  </button>
                  <button type="button" onClick={handleAddExercise} className="px-4 py-1.5 rounded-full text-xs font-medium bg-rose-600 text-white cursor-pointer">
                    Save exercise
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Red progress bar */}
          <div className="h-2 rounded-full overflow-hidden" style={{ background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#f1f3f8' }}>
            <div
              className="h-full rounded-full bg-[#e04040] transition-all duration-300"
              style={{ width: `${totalSets > 0 ? Math.round((completedSetsCount / totalSets) * 100) : 0}%` }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch flex-1">
            {/* Exercises list */}
            <div className="md:col-span-8 divide-y" style={{ borderColor: theme.subtleBorder }}>
              {exercises.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-[13.5px]" style={{ color: theme.textMuted }}>
                    No exercises added yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setExFormOpen(true)}
                    className="px-4 py-1.5 rounded-full text-xs font-medium bg-[#18181b] text-white cursor-pointer"
                  >
                    + Create your first exercise
                  </button>
                </div>
              ) : (
                exercises.map((ex, idx) => {
                  const allDone = Array.from({ length: ex.sets }, (_, s) => doneSets[`${ex.id}-${s + 1}`]).every(Boolean);
                  return (
                    <div key={ex.id} className="py-3 flex items-center gap-3 group" style={{ borderColor: theme.subtleBorder }}>
                      <span
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-[12px] font-semibold shrink-0"
                        style={{ background: ex.badgeBg, color: ex.badgeText }}
                      >
                        {allDone ? <Check className="w-4 h-4 stroke-[2.5]" /> : idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className={`text-[14px] font-medium truncate ${allDone ? 'line-through opacity-55' : ''}`} style={{ color: theme.textPrimary }}>
                          {ex.name}
                        </p>
                        <p className="text-[11.5px] truncate" style={{ color: theme.textMuted }}>
                          {ex.meta}{ex.notes ? ` · ${ex.notes}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {Array.from({ length: ex.sets }, (_, s) => {
                          const setNum = s + 1;
                          const active = Boolean(doneSets[`${ex.id}-${setNum}`]);
                          return (
                            <button
                              key={setNum}
                              type="button"
                              onClick={() => toggleSet(ex.id, setNum)}
                              aria-label={`${ex.name} set ${setNum}`}
                              className="w-7 h-7 rounded-full text-[11.5px] font-medium flex items-center justify-center cursor-pointer transition-all hover:scale-105"
                              style={
                                active
                                  ? { background: '#d63333', color: '#ffffff' }
                                  : {
                                      border: `1.5px solid ${theme.isDark ? 'rgba(255,255,255,0.22)' : '#cfd4df'}`,
                                      color: theme.textSecondary,
                                    }
                              }
                            >
                              {active ? <Check className="w-3.5 h-3.5 stroke-[2.8]" /> : setNum}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => handleDeleteExercise(ex.id)}
                          aria-label={`Remove ${ex.name}`}
                          className="p-1 text-rose-500 opacity-60 hover:opacity-100 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* THIS WEEK Body Muscle Map */}
            <div
              className="md:col-span-4 rounded-2xl p-4 flex flex-col items-center justify-between"
              style={{
                background: theme.isDark ? 'rgba(255,255,255,0.045)' : '#f8f9fc',
              }}
            >
              <p className="text-[11px] font-medium tracking-[0.1em] uppercase" style={{ color: theme.textMuted }}>
                This week
              </p>

              <svg viewBox="0 0 120 200" className="w-[104px] h-[176px] my-1" aria-label="Body muscle activity map">
                {/* Head */}
                <circle cx="60" cy="24" r="14" fill="none" stroke="#9aa3b2" strokeWidth="1.6" />
                {/* Shoulders */}
                <ellipse cx="32" cy="54" rx="11" ry="11" fill={activeMuscles.shoulders ? '#925a05' : '#e2e6ef'} />
                <ellipse cx="88" cy="54" rx="11" ry="11" fill={activeMuscles.shoulders ? '#925a05' : '#e2e6ef'} />
                {/* Chest */}
                <rect x="42" y="46" width="16" height="22" rx="6" fill={activeMuscles.chest ? '#d62828' : '#e2e6ef'} />
                <rect x="62" y="46" width="16" height="22" rx="6" fill={activeMuscles.chest ? '#d62828' : '#e2e6ef'} />
                {/* Arms */}
                <rect x="20" y="66" width="12" height="36" rx="6" fill={activeMuscles.arms ? '#6d28d9' : '#e2e6ef'} />
                <rect x="88" y="66" width="12" height="36" rx="6" fill={activeMuscles.arms ? '#6d28d9' : '#e2e6ef'} />
                {/* Core / Abs */}
                <rect x="44" y="72" width="32" height="36" rx="8" fill={activeMuscles.core ? '#059669' : '#e2e6ef'} />
                {/* Legs */}
                <rect x="41" y="114" width="16" height="58" rx="8" fill={activeMuscles.legs ? '#ea580c' : '#e6eaf2'} style={{ transition: 'fill 260ms ease' }} />
                <rect x="63" y="114" width="16" height="58" rx="8" fill={activeMuscles.legs ? '#ea580c' : '#e6eaf2'} style={{ transition: 'fill 260ms ease' }} />
              </svg>

              <p className="text-[11px] text-center" style={{ color: theme.textMuted }}>
                {Object.keys(activeMuscles).length} muscle groups hit
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* THIRD ROW (Screenshot 2): Steps Trail & Bars | Sleep Arch Dial    */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Steps Walking Trail & 7-day Bars */}
        <section id="steps-section" className="lg:col-span-6 grolan-card p-5 sm:p-6 flex flex-col gap-4 scroll-mt-20">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-normal flex items-center gap-1.5" style={{ color: theme.textPrimary }}>
                <Footprints className="w-4 h-4 text-emerald-600" />
                Steps
              </h2>
              <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
                {toLighthouse > 0 ? `${toLighthouse.toLocaleString()} more to the lighthouse` : 'Passed the lighthouse!'} ·{' '}
                {remainingSteps > 0 ? `${remainingSteps.toLocaleString()} to your 8,000 goal` : 'Goal reached!'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                updateHealthLog(todayKey, { movementMinutes: (healthToday.movementMinutes || 0) + 9 });
                showToast('Logged +1,060 steps');
              }}
              className="px-3.5 py-1.5 rounded-full text-[12px] font-medium cursor-pointer transition-transform active:scale-95"
              style={{
                background: theme.isDark ? 'rgba(255,255,255,0.12)' : '#f2f5f4',
                color: theme.textPrimary,
              }}
            >
              + Log a walk
            </button>
          </div>

          <div className="flex items-end gap-2.5">
            <DotMatrix value={stepsCount} dotSize={3.8} gap={1.9} color={theme.isDark ? '#f8fafc' : '#18181b'} />
            <span className="text-[12.5px] pb-0.5 tabular-nums" style={{ color: theme.textMuted }}>
              / 8,000 steps
            </span>
          </div>

          {/* Scenic Walking Trail SVG */}
          <div className="rounded-2xl overflow-hidden bg-gradient-to-b from-[#e8f6fb] to-[#e9f8ee] p-2">
            <svg viewBox="0 0 420 120" className="w-full h-[112px]" aria-label="Walking progress trail">
              {/* Soft hills */}
              <path d="M 0 92 Q 95 28 200 72 T 420 46 L 420 120 L 0 120 Z" fill="#dff5e7" />
              <path d="M 0 104 Q 140 60 280 96 T 420 74 L 420 120 L 0 120 Z" fill="#c9edd6" opacity="0.55" />
              {/* Dashed trail curve */}
              <path
                d="M 16 96 C 95 92 108 32 186 58 C 254 80 318 68 398 32"
                fill="none"
                stroke="#ffffff"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M 16 96 C 95 92 108 32 186 58 C 254 80 318 68 398 32"
                fill="none"
                stroke="#94a3b8"
                strokeWidth="1.5"
                strokeDasharray="4 6"
              />
              {/* Completed green path portion */}
              <path
                d="M 16 96 C 95 92 108 32 186 58"
                fill="none"
                stroke="#16a34a"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              {/* Tiny cottage */}
              <g transform="translate(88, 22)">
                <rect x="0" y="10" width="16" height="12" fill="#fff7ed" stroke="#cbd5e1" strokeWidth="1" />
                <path d="M -2 10 L 8 2 L 18 10 Z" fill="#ea580c" />
                <rect x="6" y="15" width="4" height="7" fill="#3b82f6" />
              </g>
              {/* Trees */}
              <g transform="translate(174, 34)">
                <rect x="4" y="16" width="3" height="10" fill="#78350f" />
                <circle cx="5.5" cy="12" r="7" fill="#22c55e" />
                <rect x="18" y="18" width="2.5" height="9" fill="#78350f" />
                <circle cx="19" cy="14" r="5.5" fill="#15803d" />
              </g>
              {/* Striped lighthouse */}
              <g transform="translate(302, 26)">
                <path d="M 3 34 L 5 6 L 11 6 L 13 34 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.8" />
                <rect x="4" y="14" width="8" height="5" fill="#ef4444" />
                <rect x="4" y="24" width="8" height="4" fill="#ef4444" />
                <rect x="4" y="2" width="8" height="4" fill="#f59e0b" />
              </g>
              {/* Summit flag */}
              <g transform="translate(394, 14)">
                <line x1="0" y1="0" x2="0" y2="20" stroke="#475569" strokeWidth="1.8" />
                <path d="M 0 1 L 12 5 L 0 9 Z" fill="#facc15" />
              </g>
              {/* Tiny walking figure */}
              <g transform="translate(186, 46)" className="animate-bob">
                <circle cx="0" cy="-6" r="3.5" fill="#1e293b" />
                <line x1="0" y1="-2" x2="0" y2="6" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
                <line x1="0" y1="6" x2="-3" y2="12" stroke="#1e293b" strokeWidth="1.8" />
                <line x1="0" y1="6" x2="3" y2="12" stroke="#1e293b" strokeWidth="1.8" />
              </g>
            </svg>
          </div>

          {/* 7-day mint bar chart */}
          <div className="relative pt-4">
            <div className="absolute right-0 top-1 text-[10.5px] font-medium text-emerald-700">Goal 8k</div>
            <div className="absolute left-0 right-0 top-5 border-t border-dashed border-emerald-400/55" />
            <div className="grid grid-cols-7 gap-2.5 items-end h-[126px] pt-2">
              {weekSteps.map((d) => {
                const hPct = Math.max(20, Math.min(100, Math.round((d.val / 8500) * 100)));
                return (
                  <div key={d.dateKey} className="flex flex-col items-center justify-end gap-1.5 h-full">
                    <div
                      className="w-full rounded-xl transition-all duration-300"
                      style={{
                        height: `${hPct}%`,
                        background: d.isToday
                          ? 'linear-gradient(180deg, #34d399 0%, #059669 100%)'
                          : 'linear-gradient(180deg, #b6f0cf 0%, #86e0b3 100%)',
                      }}
                    />
                    <span
                      className="text-[11px]"
                      style={{
                        color: d.isToday ? '#059669' : theme.textMuted,
                        fontWeight: d.isToday ? 700 : 400,
                      }}
                    >
                      {d.short}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Sleep Arch Dial & Dark Constellation Chart */}
        <section id="sleep-section" className="lg:col-span-6 grolan-card p-5 sm:p-6 flex flex-col justify-between gap-4 scroll-mt-20">
          <div>
            <h2 className="text-[18px] font-normal flex items-center gap-1.5" style={{ color: theme.textPrimary }}>
              <Moon className="w-4 h-4 text-violet-500" />
              Sleep
            </h2>
            <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
              Drag the moon and the sun to set tonight’s plan
            </p>
          </div>

          {/* Semicircular Draggable Arch Dial */}
          <div className="flex flex-col items-center select-none">
            <svg
              ref={sleepSvgRef}
              viewBox="0 0 280 145"
              className="w-full max-w-[300px] overflow-visible touch-none"
            >
              <defs>
                <linearGradient id="sleep-arch-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#8b5cf6" />
                  <stop offset="55%" stopColor="#a78bfa" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
              </defs>
              {/* Base arch track */}
              <path
                d="M 42 128 A 98 98 0 0 1 238 128"
                fill="none"
                stroke={theme.isDark ? 'rgba(255,255,255,0.12)' : '#e2e5ed'}
                strokeWidth="9"
                strokeLinecap="round"
              />
              {/* Active bedtime → wake arc */}
              <path
                d={activeArcPath}
                fill="none"
                stroke="url(#sleep-arch-grad)"
                strokeWidth="9"
                strokeLinecap="round"
              />
              {/* Hour labels */}
              {[20, 22, 24, 26, 28, 30, 32, 34].map((h) => {
                const p = sleepHourToPoint(h, 140, 128, 76);
                const lbl = String(h % 24).padStart(2, '0');
                return (
                  <text key={h} x={p.x} y={p.y + 3} textAnchor="middle" className="text-[9.5px] tabular-nums" fill={theme.textMuted}>
                    {lbl}
                  </text>
                );
              })}

              {/* Center readout */}
              <text x="140" y="96" textAnchor="middle" className="text-[28px] font-normal tracking-tight tabular-nums" fill={theme.textPrimary}>
                {formatDuration(plannedSleepHours)}
              </text>
              <text x="140" y="116" textAnchor="middle" className="text-[11px] tabular-nums" fill={theme.textMuted}>
                {formatSleepHour(bedHourExt)} → {formatSleepHour(wakeHourExt)}
              </text>

              {/* Draggable Moon Handle */}
              <g
                transform={`translate(${bedPt.x}, ${bedPt.y})`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  draggingSleepRef.current = 'bed';
                }}
                className="cursor-grab active:cursor-grabbing"
              >
                <circle r="13" fill="#7c3aed" stroke="#ffffff" strokeWidth="2.5" />
                <Moon className="w-3 h-3" x="-6" y="-6" color="#ffffff" />
              </g>

              {/* Draggable Sun Handle */}
              <g
                transform={`translate(${wakePt.x}, ${wakePt.y})`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  draggingSleepRef.current = 'wake';
                }}
                className="cursor-grab active:cursor-grabbing"
              >
                <circle r="13" fill="#f59e0b" stroke="#ffffff" strokeWidth="2.5" />
                <Sun className="w-3 h-3" x="-6" y="-6" color="#ffffff" />
              </g>
            </svg>

            {/* 3 Pastel Readout Pills */}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
              <span className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-[#ece5ff] text-[#5b21b6] tabular-nums">
                ☾ Bed {formatSleepHour(bedHourExt)}
              </span>
              <span className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-[#fef3c7] text-[#b45309] tabular-nums">
                ☀ Wake {formatSleepHour(wakeHourExt)}
              </span>
              <span className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-[#dcfce7] text-[#15803d]">
                {sleepOnTarget ? 'On target' : 'Need more'}
              </span>
            </div>
          </div>

          {/* Dark Midnight Constellation Chart */}
          <div
            className="rounded-2xl p-4 text-white overflow-hidden"
            style={{
              background: 'linear-gradient(145deg, #131b3a 0%, #1d2754 100%)',
            }}
          >
            <div className="flex items-center justify-between text-[11.5px] mb-2">
              <span className="opacity-90">Last 7 nights</span>
              <span className="opacity-80 tabular-nums">
                avg {weekSleep.avg.toFixed(1)}h · {weekSleep.good} good
              </span>
            </div>
            <svg viewBox="0 0 380 86" className="w-full h-[84px]" aria-label="Last 7 nights constellation chart">
              {/* Background star speckles */}
              {Array.from({ length: 18 }, (_, i) => (
                <circle
                  key={i}
                  cx={(i * 67 + 20) % 370}
                  cy={(i * 31 + 10) % 76}
                  r="1"
                  fill="#ffffff"
                  opacity="0.35"
                />
              ))}
              {/* Target line */}
              <line x1="0" y1="36" x2="380" y2="36" stroke="rgba(255,255,255,0.22)" strokeDasharray="3 5" />
              {/* Connecting constellation line */}
              <polyline
                fill="none"
                stroke="#93a8ff"
                strokeWidth="1.8"
                opacity="0.85"
                points={weekSleep.items
                  .map((it, idx) => {
                    const x = 22 + idx * 56;
                    const y = 70 - Math.max(4, Math.min(9.5, it.hours) - 4) * 9.5;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
              {/* Glowing 4-point star nodes */}
              {weekSleep.items.map((it, idx) => {
                const x = 22 + idx * 56;
                const y = 70 - Math.max(4, Math.min(9.5, it.hours) - 4) * 9.5;
                const good = it.hours >= 7;
                return (
                  <g key={it.dk} transform={`translate(${x}, ${y})`}>
                    <circle r="11" fill={good ? '#fde68a' : '#a5b4fc'} opacity="0.2" />
                    <path
                      d="M 0 -7 L 1.8 -1.8 L 7 0 L 1.8 1.8 L 0 7 L -1.8 1.8 L -7 0 L -1.8 -1.8 Z"
                      fill={good ? '#fef08a' : '#c7d2fe'}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* FOURTH ROW: Dedicated Habits Hub (Checkbox/Switch/Button/Numeric) */}
      {/* ================================================================= */}
      <section id="habits-section" className="grolan-card p-5 sm:p-6 space-y-4 scroll-mt-20">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[19px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
              <Sparkles className="w-4.5 h-4.5 text-emerald-600" />
              Habits Hub
            </h2>
            <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
              Track habits your way — checkbox, switch, tap button, or numeric counter. Syncs with your Dashboard.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewHabitOpen((v) => !v)}
            className="px-4 py-2 rounded-full text-[12.5px] font-medium flex items-center gap-1.5 cursor-pointer bg-[#18181b] text-white"
          >
            {newHabitOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {newHabitOpen ? 'Close' : 'New habit'}
          </button>
        </div>

        {newHabitOpen && (
          <div
            className="p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end"
            style={{ background: theme.isDark ? 'rgba(255,255,255,0.06)' : '#f4f6fa' }}
          >
            <label className="lg:col-span-2 space-y-1 text-[11.5px]">
              <span style={{ color: theme.textMuted }}>Habit name</span>
              <input
                type="text"
                value={habitTitle}
                onChange={(e) => setHabitTitle(e.target.value)}
                placeholder="e.g. Morning stretch, Read 20 min"
                className="sunny-input w-full rounded-xl px-3 py-2 text-xs"
              />
            </label>
            <label className="space-y-1 text-[11.5px]">
              <span style={{ color: theme.textMuted }}>Frequency</span>
              <select
                value={habitFreq}
                onChange={(e) => setHabitFreq(e.target.value as HabitFrequency)}
                className="sunny-input w-full rounded-xl px-3 py-2 text-xs"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </label>
            <label className="space-y-1 text-[11.5px]">
              <span style={{ color: theme.textMuted }}>Tracking style</span>
              <select
                value={habitMode}
                onChange={(e) => setHabitMode(e.target.value as HabitTrackMode)}
                className="sunny-input w-full rounded-xl px-3 py-2 text-xs"
              >
                <option value="checkbox">Checkbox</option>
                <option value="switch">Toggle switch</option>
                <option value="button">Tap button</option>
                <option value="numeric">Numeric counter</option>
              </select>
            </label>
            <div className="flex gap-1.5">
              <label className="space-y-1 text-[11.5px] w-16">
                <span style={{ color: theme.textMuted }}>Goal</span>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={habitTarget}
                  onChange={(e) => setHabitTarget(e.target.value)}
                  className="sunny-input w-full rounded-xl px-2 py-2 text-xs"
                />
              </label>
              <label className="space-y-1 text-[11.5px] flex-1">
                <span style={{ color: theme.textMuted }}>Unit</span>
                <input
                  type="text"
                  value={habitUnit}
                  onChange={(e) => setHabitUnit(e.target.value)}
                  placeholder="min"
                  className="sunny-input w-full rounded-xl px-2 py-2 text-xs"
                />
              </label>
            </div>
            <div className="flex items-center gap-2 justify-between">
              <div className="flex items-center gap-1">
                {HABIT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setHabitColor(c)}
                    className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${habitColor === c ? 'scale-125 ring-2 ring-offset-1 ring-black/30' : ''}`}
                    style={{ background: c }}
                    aria-label={`Pick color ${c}`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleCreateHabit}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-emerald-600 text-white cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        )}

        {data.habits.length === 0 ? (
          <div className="py-10 text-center space-y-2 rounded-2xl border border-dashed" style={{ borderColor: theme.subtleBorder }}>
            <p className="text-[13.5px]" style={{ color: theme.textMuted }}>
              No habits created yet. Add habits here and choose how you prefer to log each one.
            </p>
            <button
              type="button"
              onClick={() => setNewHabitOpen(true)}
              className="px-4 py-1.5 rounded-full text-xs font-medium bg-[#18181b] text-white cursor-pointer"
            >
              + Add your first habit
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.habits.map((h) => {
              const meta = getMetaFor(h.id);
              const done = h.completedDates.includes(todayKey);
              const skipped = meta.skippedDates.includes(todayKey);
              const numCount = meta.countsByDate[todayKey] || 0;
              const streak = computeHabitStreak(h.completedDates, meta.skippedDates);
              return (
                <div
                  key={h.id}
                  className="rounded-2xl p-4 flex flex-col justify-between gap-3 border"
                  style={{
                    background: theme.isDark ? 'rgba(255,255,255,0.04)' : '#fafbfd',
                    borderColor: done ? h.color : theme.subtleBorder,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ background: h.color }} />
                      <div className="min-w-0">
                        <p className={`text-[14px] font-medium truncate ${done ? 'line-through opacity-60' : ''}`} style={{ color: theme.textPrimary }}>
                          {h.title}
                        </p>
                        <p className="text-[11px] flex items-center gap-1.5" style={{ color: theme.textMuted }}>
                          <span className="capitalize">{meta.frequency}</span>
                          <span>·</span>
                          <span>{h.target} {h.unit}</span>
                          {streak > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-amber-600 font-medium">
                              <Flame className="w-3 h-3" /> {streak}d
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteHabit(h.id)}
                      className="text-rose-500 p-1 opacity-60 hover:opacity-100 cursor-pointer"
                      aria-label={`Delete habit ${h.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Interactive control based on user-selected tracking mode */}
                  <div className="flex items-center justify-between gap-2">
                    {meta.mode === 'checkbox' && (
                      <button
                        type="button"
                        onClick={() => toggleHabitDate(h.id, todayKey)}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
                        style={
                          done
                            ? { background: h.color, color: '#fff' }
                            : { background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#e9edf4', color: theme.textPrimary }
                        }
                      >
                        <span className="w-4 h-4 rounded border flex items-center justify-center" style={{ borderColor: done ? '#fff' : theme.textMuted }}>
                          {done && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        {done ? 'Done today' : skipped ? 'Skipped' : 'Check off'}
                      </button>
                    )}

                    {meta.mode === 'switch' && (
                      <button
                        type="button"
                        onClick={() => toggleHabitDate(h.id, todayKey)}
                        className="flex items-center gap-2 cursor-pointer"
                        aria-label={`Toggle ${h.title}`}
                      >
                        <span
                          className="w-11 h-6 rounded-full p-0.5 flex items-center transition-colors"
                          style={{ background: done ? h.color : theme.isDark ? 'rgba(255,255,255,0.18)' : '#cbd5e1' }}
                        >
                          <span className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${done ? 'translate-x-5' : 'translate-x-0'}`} />
                        </span>
                        <span className="text-xs font-medium" style={{ color: theme.textPrimary }}>
                          {done ? 'On' : 'Off'}
                        </span>
                      </button>
                    )}

                    {meta.mode === 'button' && (
                      <button
                        type="button"
                        onClick={() => toggleHabitDate(h.id, todayKey)}
                        className="px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-transform active:scale-95"
                        style={
                          done
                            ? { background: h.color, color: '#fff' }
                            : { background: '#18181b', color: '#fff' }
                        }
                      >
                        {done ? 'Completed ✓' : 'Complete now'}
                      </button>
                    )}

                    {meta.mode === 'numeric' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => bumpHabitNumeric(h.id, -1, h.target, done)}
                          className="w-7 h-7 rounded-lg text-sm font-semibold cursor-pointer"
                          style={{ background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#e5e7eb', color: theme.textPrimary }}
                        >
                          −
                        </button>
                        <span className="text-xs font-semibold tabular-nums min-w-[44px] text-center" style={{ color: theme.textPrimary }}>
                          {numCount}/{h.target}
                        </span>
                        <button
                          type="button"
                          onClick={() => bumpHabitNumeric(h.id, 1, h.target, done)}
                          className="w-7 h-7 rounded-lg text-sm font-semibold text-white cursor-pointer"
                          style={{ background: h.color }}
                        >
                          +
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-1">
                      <select
                        value={meta.mode}
                        onChange={(e) => updateHabitMode(h.id, e.target.value as HabitTrackMode)}
                        className="rounded-lg px-1.5 py-1 text-[10.5px] bg-transparent border cursor-pointer"
                        style={{ borderColor: theme.subtleBorder, color: theme.textMuted }}
                        title="Change tracking style"
                      >
                        <option value="checkbox">Box</option>
                        <option value="switch">Switch</option>
                        <option value="button">Button</option>
                        <option value="numeric">Count</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => toggleSkipHabit(h.id)}
                        className={`p-1.5 rounded-lg cursor-pointer ${skipped ? 'bg-amber-100 text-amber-700' : ''}`}
                        style={!skipped ? { color: theme.textMuted } : undefined}
                        title={skipped ? 'Undo skip day' : 'Skip today (keeps streak)'}
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
