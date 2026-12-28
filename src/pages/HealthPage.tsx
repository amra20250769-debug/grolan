import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Dumbbell,
  Footprints,
  Droplet,
  Moon,
  RotateCcw,
  ShoppingBasket,
  Sun,
  Utensils,
  Plus,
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

interface ExerciseDef {
  id: string;
  name: string;
  meta: string;
  sets: number;
  muscles: ('chest' | 'shoulders' | 'arms' | 'back' | 'core' | 'legs')[];
  badgeBg: string;
  badgeText: string;
}

const EXERCISES: ExerciseDef[] = [
  { id: 'pushups', name: 'Push-ups', meta: '3 × 12 reps · Chest, Arms', sets: 3, muscles: ['chest', 'arms'], badgeBg: '#ffe2e2', badgeText: '#c53030' },
  { id: 'press', name: 'Dumbbell press', meta: '3 × 10 × 8 kg · Shoulders, Arms', sets: 3, muscles: ['shoulders', 'arms'], badgeBg: '#fef3c7', badgeText: '#b45309' },
  { id: 'row', name: 'Bent-over row', meta: '3 × 10 × 10 kg · Upper back, Arms', sets: 3, muscles: ['back', 'arms'], badgeBg: '#e0f2fe', badgeText: '#0369a1' },
  { id: 'raises', name: 'Shoulder raises', meta: '3 × 12 × 5 kg · Shoulders', sets: 3, muscles: ['shoulders'], badgeBg: '#f3e8ff', badgeText: '#7e22ce' },
  { id: 'hollow', name: 'Hollow hold', meta: '2 × 45s · Core', sets: 2, muscles: ['core'], badgeBg: '#dcfce7', badgeText: '#15803d' },
  { id: 'squats', name: 'Goblet squats', meta: '3 × 12 · Quads, Glutes, Legs', sets: 3, muscles: ['legs'], badgeBg: '#ffedd5', badgeText: '#c2410c' },
];

const TOTAL_SETS = EXERCISES.reduce((sum, ex) => sum + ex.sets, 0);

interface PlateDef {
  key: 'veg' | 'protein' | 'grains' | 'fruit';
  label: string;
  goal: number;
  color: string;
  soft: string;
}

const PLATE_GROUPS: PlateDef[] = [
  { key: 'veg', label: 'Vegetables', goal: 3, color: '#16a34a', soft: '#d9f5e3' },
  { key: 'protein', label: 'Protein', goal: 2, color: '#ef4444', soft: '#fde1e1' },
  { key: 'grains', label: 'Grains', goal: 2, color: '#f59e0b', soft: '#fef0c7' },
  { key: 'fruit', label: 'Fruit', goal: 2, color: '#8b5cf6', soft: '#ece5ff' },
];

const WEEKLY_MEALS = [
  { day: 'MON', name: 'Lentil soup', bg: '#efe7fd', items: ['Red lentils', 'Carrots', 'Onions'] },
  { day: 'TUE', name: 'Chickpea curry', bg: '#e3f9ec', items: ['Chickpeas', 'Coconut milk', 'Spinach'] },
  { day: 'WED', name: 'Pasta primavera', bg: '#e3f9ec', items: ['Pasta', 'Courgette', 'Parmesan'] },
  { day: 'THU', name: 'Salmon + greens', bg: '#e3f9ec', items: ['Salmon', 'Broccoli', 'Lemons'] },
  { day: 'FRI', name: 'Veggie tacos', bg: '#e3f9ec', items: ['Tortillas', 'Black beans', 'Avocados'] },
  { day: 'SAT', name: 'Shakshuka', bg: '#e3f9ec', items: ['Tomatoes', 'Peas', 'Potatoes'] },
  { day: 'SUN', name: 'Roast bowl', bg: '#e3f9ec', items: ['Rice', 'Carrots', 'Broccoli'] },
];

const DEFAULT_GROCERY = [
  'Avocados', 'Black beans', 'Broccoli', 'Carrots', 'Chickpeas', 'Coconut milk',
  'Courgette', 'Lemons', 'Onions', 'Parmesan', 'Pasta', 'Peas',
  'Potatoes', 'Red lentils', 'Rice', 'Salmon', 'Spinach', 'Tomatoes', 'Tortillas',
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
    addFamilyTask,
    toggleFamilyTask,
    showToast,
  } = usePlanner();
  const { triggerReaction } = useAvatar();

  const healthToday = getHealthLog(todayKey);
  const waterGoal = Math.max(1, data.settings.waterGoal || 8);
  const waterLeft = Math.max(0, waterGoal - healthToday.waterGlasses);
  const waterPct = Math.min(100, Math.round((healthToday.waterGlasses / waterGoal) * 100));
  const waterMl = healthToday.waterGlasses * 250;
  const waterGoalMl = waterGoal * 250;
  const [bottleShakeTick, setBottleShakeTick] = useState(0);
  const [bottleShaking, setBottleShaking] = useState(false);

  const handleDrinkBottle = () => {
    incrementWater(todayKey, 1);
    playChime('splash', data.settings.soundEnabled);
    triggerReaction('sip', 'Stay hydrated! +1 glass logged');
    setBottleShakeTick((t) => t + 1);
    setBottleShaking(true);
    window.setTimeout(() => setBottleShaking(false), 560);
  };

  const stepsCount = Math.min(18000, Math.round((healthToday.movementMinutes || 36) * 118));
  const stepsPct = Math.min(100, Math.round((stepsCount / 8000) * 100));
  const remainingSteps = Math.max(0, 8000 - stepsCount);
  const toLighthouse = Math.max(0, 6000 - stepsCount);

  // Gym state (persisted per day in localStorage)
  const [doneSets, setDoneSets] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(`grolan-gym-${todayKey}`);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {
      'pushups-1': true,
      'pushups-2': true,
      'pushups-3': true,
      'press-1': true,
    };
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
    () => Object.values(doneSets).filter(Boolean).length,
    [doneSets]
  );

  const activeMuscles = useMemo(() => {
    const map: Record<string, boolean> = {};
    EXERCISES.forEach((ex) => {
      for (let i = 1; i <= ex.sets; i++) {
        if (doneSets[`${ex.id}-${i}`]) {
          ex.muscles.forEach((m) => (map[m] = true));
        }
      }
    });
    return map;
  }, [doneSets]);

  const toggleSet = (exId: string, setNum: number) => {
    const key = `${exId}-${setNum}`;
    setDoneSets((prev) => {
      const next = !prev[key];
      if (next) setRestSeconds(60);
      return { ...prev, [key]: next };
    });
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

  // Plate portions state (persisted per day)
  const [plateCounts, setPlateCounts] = useState<Record<PlateDef['key'], number>>(() => {
    try {
      const raw = localStorage.getItem(`grolan-plate-${todayKey}`);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return { veg: 1, protein: 1, grains: 1, fruit: 0 };
  });

  useEffect(() => {
    try {
      localStorage.setItem(`grolan-plate-${todayKey}`, JSON.stringify(plateCounts));
    } catch {
      // ignore
    }
  }, [plateCounts, todayKey]);

  const totalPortions = Object.values(plateCounts).reduce((a, b) => a + b, 0);
  const platePct = Math.round((totalPortions / 9) * 100);

  const bumpPlate = (key: PlateDef['key'], goal: number) => {
    setPlateCounts((prev) => ({
      ...prev,
      [key]: prev[key] >= goal ? 0 : prev[key] + 1,
    }));
  };

  // Grocery list local checked overlay + real familyTasks integration
  const [checkedGrocery, setCheckedGrocery] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem('grolan-grocery-checked');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return { Carrots: true, Onions: true, 'Red lentils': true };
  });

  useEffect(() => {
    try {
      localStorage.setItem('grolan-grocery-checked', JSON.stringify(checkedGrocery));
    } catch {
      // ignore
    }
  }, [checkedGrocery]);

  const familyShopping = data.familyTasks.filter((t) => t.kind === 'shopping');
  const groceryCount = DEFAULT_GROCERY.filter((item) => checkedGrocery[item]).length;

  const handleMealClick = (mealName: string, items: string[]) => {
    const firstNew = items.find(
      (i) => !familyShopping.some((ft) => ft.title.toLowerCase() === i.toLowerCase())
    );
    if (firstNew) {
      addFamilyTask({
        title: firstNew,
        kind: 'shopping',
        assigneeId: data.familyMembers[0]?.id || '',
        completed: false,
        dueDate: todayKey,
      });
    }
    showToast(`Added ${mealName} ingredients to shared grocery list`);
  };

  // 7-day steps history
  const weekSteps = useMemo(() => {
    const fallback = [5600, 4200, 7400, 5800, 6900, 4700];
    return Array.from({ length: 7 }, (_, i) => {
      const dk = addDays(todayKey, i - 6);
      const dt = new Date(Number(dk.slice(0, 4)), Number(dk.slice(5, 7)) - 1, Number(dk.slice(8, 10)));
      const short = dt.toLocaleDateString('en-US', { weekday: 'short' });
      const val = i === 6 ? stepsCount : fallback[i];
      return { dateKey: dk, short, letter: short[0], val, isToday: i === 6 };
    });
  }, [todayKey, stepsCount]);

  // 7-night sleep constellation points
  const weekSleep = useMemo(() => {
    const fallback = [6.4, 7.1, 7.8, 5.9, 7.4, 6.6];
    const items = Array.from({ length: 7 }, (_, i) => {
      const dk = addDays(todayKey, i - 6);
      const log = data.healthLogs.find((l) => l.date === dk);
      const h = i === 6 ? plannedSleepHours : log?.sleepHours ?? fallback[i];
      return { dk, hours: h };
    });
    const avg = items.reduce((sum, it) => sum + it.hours, 0) / 7;
    const good = items.filter((it) => it.hours >= 7).length;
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
          Water, a workout, a walk, a good night and a full plate.
        </p>
      </div>

      {/* ================================================================= */}
      {/* 4 MATTE CLAY METRIC TILES: Water | Steps | Gym | Sleep            */}
      {/* ================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 items-stretch">
        {/* 1. Water */}
        <section
          className="clay-tile clay-matte-blue p-4 overflow-hidden min-h-[176px] flex flex-col justify-between text-white"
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
              onClick={handleDrinkBottle}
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
                <p>glasses</p>
              </div>
            </div>
            <p className="text-[11px] font-medium mt-2 opacity-90 tabular-nums">
              {waterLeft > 0 ? `${waterMl} / ${waterGoalMl} ml` : 'Daily goal reached!'}
            </p>
          </div>
        </section>

        {/* 2. Steps */}
        <section
          className="clay-tile clay-matte-green p-4 overflow-hidden min-h-[176px] flex flex-col justify-between text-white"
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
              const hPct = Math.max(25, Math.min(100, Math.round((d.val / 8000) * 100)));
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
          className="clay-tile clay-matte-orange p-4 overflow-hidden min-h-[176px] flex flex-col justify-between text-white"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="flex items-center gap-1.5 text-[14.5px] font-medium shrink-0">
              <Dumbbell className="w-4 h-4" />
              Gym
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/22 truncate">
              Full body + core
            </span>
          </div>

          <div className="flex items-end justify-between gap-1 my-1">
            <div className="flex items-end gap-2">
              <DotMatrix value={completedSetsCount} dotSize={3.4} gap={1.7} color="#ffffff" />
              <div className="text-[11px] leading-tight pb-0.5 opacity-95">
                <p>of {TOTAL_SETS}</p>
                <p>sets</p>
              </div>
            </div>
            <HeadbandGymBuddy lifting className="w-12 h-11 shrink-0 -mb-1" />
          </div>

          <div
            className="grid gap-[3px] pt-1"
            style={{ gridTemplateColumns: `repeat(${TOTAL_SETS}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: TOTAL_SETS }, (_, i) => (
              <span
                key={i}
                className="h-4 rounded-[3px] transition-colors"
                style={{
                  background: i < completedSetsCount ? '#ffffff' : 'rgba(255,255,255,0.28)',
                }}
              />
            ))}
          </div>
        </section>

        {/* 4. Sleep */}
        <section
          className="clay-tile clay-matte-purple p-4 overflow-hidden min-h-[176px] flex flex-col justify-between text-white"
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
        <section className="lg:col-span-4 grolan-card p-5 flex flex-col justify-between min-h-[340px]">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-[18px] font-normal flex items-center gap-1.5" style={{ color: theme.textPrimary }}>
                <Droplet className="w-4 h-4 text-sky-500" />
                Water
              </h2>
              <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
                {waterMl} / {waterGoalMl} ml · {healthToday.waterGlasses} of {waterGoal} glasses
              </p>
            </div>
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

          {/* Interactive Water Bottle */}
          <button
            type="button"
            onClick={handleDrinkBottle}
            className="relative mx-auto my-2 flex flex-col items-center cursor-pointer group focus-visible:outline-2 rounded-3xl"
            aria-label="Tap bottle to drink one glass of water"
          >
            <span className="mb-2 px-3 py-1 rounded-full text-[11.5px] font-medium bg-[#0e74c8] text-white clay-pill">
              {waterLeft > 0 ? 'Tap to pour +250 ml' : 'Hydrated!'}
            </span>
            <svg
              key={bottleShakeTick}
              viewBox="0 0 130 220"
              className={`w-[124px] h-[208px] transition-transform group-hover:scale-[1.03] group-active:scale-95 ${bottleShaking ? 'animate-bottle-shake' : ''}`}
            >
              <defs>
                <clipPath id="bottle-clip">
                  <rect x="20" y="42" width="90" height="168" rx="22" />
                </clipPath>
                <linearGradient id="bottle-water" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#72c7ff" />
                  <stop offset="55%" stopColor="#3b94f6" />
                  <stop offset="100%" stopColor="#1e56cc" />
                </linearGradient>
              </defs>
              {/* Cap */}
              <rect x="40" y="6" width="50" height="22" rx="6" fill="#2563eb" />
              <rect x="34" y="28" width="62" height="14" rx="5" fill="#93c5fd" />
              {/* Bottle shell */}
              <rect
                x="20"
                y="42"
                width="90"
                height="168"
                rx="22"
                fill={theme.isDark ? 'rgba(255,255,255,0.06)' : '#f5f9ff'}
                stroke={theme.isDark ? 'rgba(147,197,253,0.45)' : '#c7d5e8'}
                strokeWidth="3.5"
              />
              {/* Water fill */}
              <g clipPath="url(#bottle-clip)">
                <rect
                  x="16"
                  y={208 - (waterPct / 100) * 158}
                  width="98"
                  height="180"
                  fill="url(#bottle-water)"
                  style={{ transition: 'y 420ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
                {/* Soft liquid meniscus wave */}
                <path
                  d={`M 16 ${208 - (waterPct / 100) * 158} Q 45 ${202 - (waterPct / 100) * 158} 65 ${208 - (waterPct / 100) * 158} T 114 ${208 - (waterPct / 100) * 158} L 114 220 L 16 220 Z`}
                  fill="#a6dbff"
                  opacity="0.38"
                  style={{ transition: 'd 420ms ease' }}
                />
                {/* Rising animated bubbles on pour */}
                {bottleShakeTick > 0 && waterPct > 0 && (
                  <g>
                    <circle cx="48" cy={196 - (waterPct / 100) * 90} r="4" fill="#ffffff" opacity="0.65" className="animate-bob" style={{ animationDuration: '0.9s' }} />
                    <circle cx="76" cy={186 - (waterPct / 100) * 60} r="5.5" fill="#ffffff" opacity="0.55" className="animate-bob" style={{ animationDuration: '1.1s' }} />
                    <circle cx="62" cy={198 - (waterPct / 100) * 110} r="3" fill="#ffffff" opacity="0.7" className="animate-bob" style={{ animationDuration: '0.75s' }} />
                  </g>
                )}
                {/* Glass graduation lines */}
                {Array.from({ length: waterGoal - 1 }, (_, idx) => {
                  const y = 208 - ((idx + 1) / waterGoal) * 158;
                  return (
                    <line
                      key={idx}
                      x1="28"
                      y1={y}
                      x2="42"
                      y2={y}
                      stroke="rgba(255,255,255,0.65)"
                      strokeWidth="1.5"
                    />
                  );
                })}
              </g>
              {/* Crisp ml badge centered on bottle */}
              <g transform="translate(65, 132)">
                <rect x="-32" y="-16" width="64" height="32" rx="10" fill="rgba(255,255,255,0.88)" />
                <text x="0" y="-1" textAnchor="middle" className="text-[12px] font-bold tabular-nums" fill="#0f172a">
                  {waterMl} ml
                </text>
                <text x="0" y="11" textAnchor="middle" className="text-[8.5px] font-medium tabular-nums" fill="#475569">
                  {waterPct}% full
                </text>
              </g>
              {/* Glass reflection */}
              <rect x="30" y="54" width="8" height="140" rx="4" fill="#ffffff" opacity="0.28" />
            </svg>
          </button>
        </section>

        {/* Gym Workout Card + THIS WEEK Muscle Map */}
        <section className="lg:col-span-8 grolan-card p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-normal flex items-center gap-1.5" style={{ color: theme.textPrimary }}>
                <Dumbbell className="w-4 h-4 text-rose-500" />
                Gym
              </h2>
              <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
                Full body + core · {completedSetsCount} of {TOTAL_SETS} sets
              </p>
            </div>
            <span
              className="px-3 py-1.5 rounded-full text-[11.5px] font-medium tabular-nums"
              style={{
                background: restSeconds > 0 ? '#ffe029' : theme.isDark ? 'rgba(255,255,255,0.1)' : '#f2f4f8',
                color: restSeconds > 0 ? '#18181b' : theme.textSecondary,
              }}
            >
              {restSeconds > 0 ? `Rest: ${restSeconds}s left` : '60 s rest after each set'}
            </span>
          </div>

          {/* Red progress bar */}
          <div className="h-2 rounded-full overflow-hidden" style={{ background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#f1f3f8' }}>
            <div
              className="h-full rounded-full bg-[#e04040] transition-all duration-300"
              style={{ width: `${Math.round((completedSetsCount / TOTAL_SETS) * 100)}%` }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch flex-1">
            {/* Exercises list */}
            <div className="md:col-span-8 divide-y" style={{ borderColor: theme.subtleBorder }}>
              {EXERCISES.map((ex, idx) => {
                const allDone = Array.from({ length: ex.sets }, (_, s) => doneSets[`${ex.id}-${s + 1}`]).every(Boolean);
                return (
                  <div key={ex.id} className="py-3 flex items-center gap-3" style={{ borderColor: theme.subtleBorder }}>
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
                        {ex.meta}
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
                                ? { background: idx === 1 ? '#926500' : '#d63333', color: '#ffffff' }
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
                    </div>
                  </div>
                );
              })}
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
        <section className="lg:col-span-6 grolan-card p-5 sm:p-6 flex flex-col gap-4">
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
        <section className="lg:col-span-6 grolan-card p-5 sm:p-6 flex flex-col justify-between gap-4">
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
      {/* FOURTH ROW (Screenshot 3): Today's Plate | Weekly Meals & Grocery */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Today's Plate 4-Quadrant Interactive Card */}
        <section className="lg:col-span-4 grolan-card p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-[18px] font-normal flex items-center gap-1.5" style={{ color: theme.textPrimary }}>
              <Utensils className="w-4 h-4 text-amber-600" />
              Today’s plate
            </h2>
            <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
              {totalPortions} of 9 portions · tap the plate to add one
            </p>
          </div>

          <div className="flex items-center justify-center my-1">
            <svg viewBox="0 0 220 220" className="w-[196px] h-[196px]">
              {/* Plate outer rim */}
              <circle cx="110" cy="110" r="102" fill="#ffffff" stroke="#e5e9f0" strokeWidth="2.5" />

              {PLATE_GROUPS.map((g, idx) => {
                // Quadrants: veg (top-right), protein (bottom-right), grains (bottom-left), fruit (top-left)
                const angles = [
                  [-90, 0],
                  [0, 90],
                  [90, 180],
                  [180, 270],
                ][idx];
                const a0 = (angles[0] * Math.PI) / 180;
                const a1 = (angles[1] * Math.PI) / 180;
                const outerR = 86;
                const ratio = Math.min(1, plateCounts[g.key] / g.goal);
                const innerR = 24 + ratio * (outerR - 24);
                const makeWedge = (r: number) => {
                  const x0 = 110 + Math.cos(a0) * r;
                  const y0 = 110 + Math.sin(a0) * r;
                  const x1 = 110 + Math.cos(a1) * r;
                  const y1 = 110 + Math.sin(a1) * r;
                  return `M 110 110 L ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1} Z`;
                };
                return (
                  <g
                    key={g.key}
                    onClick={() => bumpPlate(g.key, g.goal)}
                    className="cursor-pointer transition-opacity hover:opacity-90"
                  >
                    <path d={makeWedge(outerR)} fill={g.soft} stroke="#ffffff" strokeWidth="4" />
                    {ratio > 0 && (
                      <path
                        d={makeWedge(innerR)}
                        fill={g.color}
                        stroke="#ffffff"
                        strokeWidth="4"
                        opacity="0.92"
                      />
                    )}
                  </g>
                );
              })}

              {/* Center percentage circle */}
              <circle cx="110" cy="110" r="24" fill="#ffffff" />
              <text x="110" y="115" textAnchor="middle" className="text-[13px] font-semibold tabular-nums" fill="#18181b">
                {platePct}%
              </text>
            </svg>
          </div>

          <div className="space-y-2.5">
            {PLATE_GROUPS.map((g) => {
              const count = plateCounts[g.key];
              const pct = Math.min(100, (count / g.goal) * 100);
              return (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => bumpPlate(g.key, g.goal)}
                  className="w-full text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between text-[12.5px] mb-1">
                    <span className="flex items-center gap-2 font-medium" style={{ color: theme.textPrimary }}>
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: g.color }} />
                      {g.label}
                    </span>
                    <span className="tabular-nums text-[12px]" style={{ color: theme.textMuted }}>
                      {count}/{g.goal}
                    </span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: g.soft }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, background: g.color }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* This week's meals & shared grocery list */}
        <section className="lg:col-span-8 grolan-card p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-normal flex items-center gap-1.5" style={{ color: theme.textPrimary }}>
                <ShoppingBasket className="w-4 h-4 text-emerald-600" />
                This week’s meals
              </h2>
              <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
                Tap a meal to add it to the list
              </p>
            </div>
            <span
              className="px-3 py-1 rounded-full text-[11.5px] font-medium tabular-nums"
              style={{
                background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#f2f4f8',
                color: theme.textSecondary,
              }}
            >
              {groceryCount}/{DEFAULT_GROCERY.length} in basket
            </span>
          </div>

          {/* Horizontal row of meal day tiles */}
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {WEEKLY_MEALS.map((meal) => (
              <button
                key={meal.day}
                type="button"
                onClick={() => handleMealClick(meal.name, meal.items)}
                className="min-w-[116px] rounded-2xl p-3 text-left shrink-0 cursor-pointer transition-transform hover:-translate-y-0.5"
                style={{
                  background: theme.isDark ? 'rgba(255,255,255,0.08)' : meal.bg,
                  color: theme.isDark ? '#f8fafc' : '#18181b',
                }}
              >
                <p className="text-[10.5px] font-semibold tracking-wider opacity-70">{meal.day}</p>
                <p className="text-[13px] font-medium leading-snug mt-1">{meal.name}</p>
              </button>
            ))}
          </div>

          <p className="text-[11px] font-medium tracking-[0.1em] uppercase pt-1" style={{ color: theme.textMuted }}>
            Grocery list · made from the plan · shared with family
          </p>

          {/* 2-Column Grocery Checklist */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-2.5">
            {DEFAULT_GROCERY.map((item) => {
              const checked = Boolean(checkedGrocery[item]);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() =>
                    setCheckedGrocery((prev) => ({ ...prev, [item]: !prev[item] }))
                  }
                  className="flex items-center gap-2.5 text-left cursor-pointer group"
                >
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors"
                    style={
                      checked
                        ? { background: '#18181b', color: '#ffffff' }
                        : { border: `1.5px solid ${theme.isDark ? 'rgba(255,255,255,0.28)' : '#cbd5e1'}` }
                    }
                  >
                    {checked && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <span
                    className={`text-[13.5px] ${checked ? 'line-through opacity-45' : ''}`}
                    style={{ color: theme.textPrimary }}
                  >
                    {item}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Synced extra items from Family shopping list */}
          {familyShopping.length > 0 && (
            <div className="pt-3 border-t flex flex-wrap gap-2" style={{ borderColor: theme.subtleBorder }}>
              {familyShopping.map((ft) => (
                <button
                  key={ft.id}
                  type="button"
                  onClick={() => toggleFamilyTask(ft.id)}
                  className={`px-3 py-1 rounded-full text-[12px] flex items-center gap-1.5 cursor-pointer ${
                    ft.completed ? 'line-through opacity-50' : ''
                  }`}
                  style={{
                    background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#f2f4f8',
                    color: theme.textPrimary,
                  }}
                >
                  <Check className={`w-3 h-3 ${ft.completed ? 'text-emerald-600' : 'opacity-30'}`} />
                  {ft.title}
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
