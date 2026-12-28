import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, Cloud, Coffee, Minus, Pause, Play, Plus, RotateCcw, Search, Sparkles, Sprout, Ticket, Timer, X } from 'lucide-react';
import { useAvatar } from '../context/AvatarContext';
import { usePlanner } from '../context/PlannerContext';
import { SkyThemeConfig } from '../lib/skyTheme';
import {
  CatalogPlant,
  getGrowthStage,
  PLANT_CATALOG,
  PLANT_FAMILIES,
  PlantVariety,
  STAGE_HOURS_HINTS,
  STAGE_LABELS,
} from '../lib/plantCatalog';
import {
  awardStudyXp,
  computeBadges,
  getLevelInfo,
  loadStudyProgress,
  skipRestPass,
  StudyProgressState,
  useRestPass,
} from '../lib/studyProgress';
import { toDateKey } from '../lib/dates';
import { playChime } from '../lib/sound';
import { launchConfetti } from '../lib/confetti';

interface StudyPageProps {
  theme: SkyThemeConfig;
}

const PRESETS = [
  { label: '15m', sec: 15 * 60 },
  { label: '25m', sec: 25 * 60 },
  { label: '45m', sec: 45 * 60 },
  { label: '1h', sec: 60 * 60 },
  { label: '2h', sec: 120 * 60 },
];

const STUDY_PLANTS_KEY = 'grolan-study-plants-v1';

function formatClock(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function StudyPage({ theme }: StudyPageProps) {
  const { data, todayKey, adjustStudyHours, showToast } = usePlanner();
  const { triggerReaction } = useAvatar();
  const [selectedDayKey, setSelectedDayKey] = useState<string>(todayKey);
  const [progress, setProgress] = useState<StudyProgressState>(() => loadStudyProgress(todayKey));
  const [relaxModalOpen, setRelaxModalOpen] = useState(false);

  const levelInfo = getLevelInfo(progress.xp);
  const badges = useMemo(() => computeBadges(progress), [progress]);
  const daysToNextPass = 7 - (progress.streakDays % 7 || 0);

  // Per-day planted variety ID (persisted in localStorage)
  const [plantedMap, setPlantedMap] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(STUDY_PLANTS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(STUDY_PLANTS_KEY, JSON.stringify(plantedMap));
    } catch {
      // ignore
    }
  }, [plantedMap]);

  // Catalog filter state
  const [familyFilter, setFamilyFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Last 7 days meadow plots
  const weekDays = useMemo(() => {
    const out: { key: string; label: string; short: string; hours: number; isToday: boolean; variety: PlantVariety }[] = [];
    const base = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      const key = toDateKey(d);
      const defaultIdx = (d.getDate() * 7 + i * 11) % PLANT_CATALOG.length;
      const pickedId = plantedMap[key];
      const variety =
        PLANT_CATALOG.find((p) => p.id === pickedId) || PLANT_CATALOG[defaultIdx];
      out.push({
        key,
        label: d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }),
        short: i === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' }),
        hours: data.studyByDate[key] || 0,
        isToday: i === 0,
        variety,
      });
    }
    return out;
  }, [data.studyByDate, plantedMap]);

  const activeDay = weekDays.find((d) => d.key === selectedDayKey) || weekDays[weekDays.length - 1];
  const activeStage = getGrowthStage(activeDay.hours);
  const weekTotal = weekDays.reduce((acc, d) => acc + d.hours, 0);

  const streak = useMemo(() => {
    let count = 0;
    for (let i = weekDays.length - 1; i >= 0; i--) {
      if (weekDays[i].hours > 0) count++;
      else break;
    }
    return count;
  }, [weekDays]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PLANT_CATALOG.filter((p) => {
      if (familyFilter !== 'All' && p.family !== familyFilter) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.family.toLowerCase().includes(q);
    });
  }, [familyFilter, searchQuery]);

  const plantVarietyOnDay = (variety: PlantVariety) => {
    setPlantedMap((prev) => ({ ...prev, [activeDay.key]: variety.id }));
    playChime('seed', data.settings.soundEnabled);
    showToast(`Planted ${variety.name} on ${activeDay.short}`);
  };

  // Focus timer (supports custom hours/minutes)
  const [durationSec, setDurationSec] = useState(25 * 60);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [customHrs, setCustomHrs] = useState('1');
  const [customMin, setCustomMin] = useState('30');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }
    timerRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playChime('complete', data.settings.soundEnabled);
          launchConfetti(55);
          const hrsLogged = Math.max(0.25, Math.round((durationSec / 3600) * 4) / 4);
          adjustStudyHours(todayKey, hrsLogged);
          const { state: nextProg, earnedPass } = awardStudyXp(35, 'session', todayKey);
          setProgress(nextProg);
          triggerReaction('celebrate', earnedPass ? '7-day streak! Earned a Rest Pass!' : 'Session done! +35 XP!');
          showToast(earnedPass ? `Session complete! +35 XP & +1 Rest Pass!` : `Session complete! +35 XP & +${hrsLogged}h`);
          return durationSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [running, durationSec, adjustStudyHours, todayKey, data.settings.soundEnabled, showToast]);

  const choosePreset = (sec: number) => {
    setRunning(false);
    setCustomOpen(false);
    setDurationSec(sec);
    setSecondsLeft(sec);
  };

  const timerPct = 1 - secondsLeft / Math.max(1, durationSec);
  const ringRadius = 56;
  const ringCirc = 2 * Math.PI * ringRadius;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
        <div>
          <h1 className="text-[36px] sm:text-[44px] font-light tracking-[-0.03em] leading-[1.06]" style={{ color: theme.textPrimary }}>
            Study Garden
          </h1>
          <p className="text-[14px] mt-1" style={{ color: theme.textSecondary }}>
            An open plain meadow with {PLANT_CATALOG.length} plant & tree varieties that grow as you study.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Corner Rest Pass Token Counter Badge */}
          <button
            type="button"
            onClick={() => setRelaxModalOpen(true)}
            className="clay-tile px-4 py-2.5 text-white min-w-[116px] text-left cursor-pointer"
            style={{ background: 'linear-gradient(145deg, #ec4899 0%, #9333ea 100%)' }}
            title="View Rest Passes earned from 7-day study streaks"
          >
            <div className="text-[10.5px] opacity-90 flex items-center gap-1">
              <Ticket className="w-3.5 h-3.5" /> Rest Passes
            </div>
            <div className="text-[22px] font-semibold tabular-nums leading-tight">{progress.restPasses}</div>
          </button>
          <div className="clay-tile clay-matte-green px-4 py-2.5 text-white min-w-[96px]">
            <div className="text-[10.5px] opacity-85">This week</div>
            <div className="text-[22px] font-semibold tabular-nums leading-tight">{weekTotal.toFixed(1)}h</div>
          </div>
          <div className="clay-tile clay-matte-blue px-4 py-2.5 text-white min-w-[96px]">
            <div className="text-[10.5px] opacity-85">Streak</div>
            <div className="text-[22px] font-semibold tabular-nums leading-tight">{Math.max(streak, progress.streakDays)}d</div>
          </div>
        </div>
      </div>

      {/* Comeback Quest Banner (when missed day with 0 passes) */}
      {progress.comebackMessage && (
        <div className="rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-amber-100/90 text-amber-900 border border-amber-300 text-xs font-medium">
          <span>{progress.comebackMessage}</span>
          <button
            type="button"
            onClick={() => {
              const { state } = awardStudyXp(25, 'study', todayKey);
              setProgress(state);
              triggerReaction('cheer', 'Comeback complete! +25 XP restored!');
              showToast('Comeback quest finished! +25 XP restored');
            }}
            className="px-3 py-1 rounded-full bg-amber-900 text-white cursor-pointer"
          >
            Complete Quick Review (+25 XP)
          </button>
        </div>
      )}

      {/* XP, Level & Achievement Badges Strip */}
      <section className="grolan-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="w-14 h-14 rounded-2xl flex flex-col items-center justify-center text-white shadow-lg"
              style={{ background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)' }}
            >
              <span className="text-[10px] font-semibold uppercase opacity-85">LVL</span>
              <span className="text-[22px] font-bold leading-none tabular-nums">{levelInfo.level}</span>
            </div>
            <div>
              <h2 className="text-[18px] font-medium flex items-center gap-2" style={{ color: theme.textPrimary }}>
                {levelInfo.title}
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 tabular-nums">
                  {progress.xp} XP
                </span>
              </h2>
              <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
                {levelInfo.xpIntoLevel} / {levelInfo.xpForNext} XP to Level {levelInfo.level + 1} · {daysToNextPass} more day{daysToNextPass === 1 ? '' : 's'} for +1 Rest Pass
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {Array.from({ length: 7 }, (_, i) => {
              const filled = i < (progress.streakDays % 7 || (progress.streakDays > 0 && progress.streakDays % 7 === 0 ? 7 : 0));
              return (
                <span
                  key={i}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold transition-all"
                  style={
                    filled
                      ? { background: 'linear-gradient(135deg, #ec4899, #9333ea)', color: '#fff', boxShadow: '0 4px 10px -4px rgba(147,51,234,0.6)' }
                      : { background: theme.subtleBg, color: theme.textMuted }
                  }
                  title={`Day ${i + 1} toward Rest Pass`}
                >
                  {i === 6 ? <Ticket className="w-3.5 h-3.5" /> : i + 1}
                </span>
              );
            })}
          </div>
        </div>

        {/* Unlockable Achievement Badges */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {badges.map((b) => (
            <div
              key={b.id}
              title={b.desc}
              className={`shrink-0 px-3 py-1.5 rounded-full text-[11.5px] font-medium flex items-center gap-1.5 border ${
                b.unlocked ? '' : 'opacity-45 grayscale'
              }`}
              style={{
                background: b.unlocked ? `${b.color}1a` : theme.subtleBg,
                borderColor: b.unlocked ? `${b.color}66` : theme.subtleBorder,
                color: theme.textPrimary,
              }}
            >
              <Award className="w-3.5 h-3.5" style={{ color: b.color }} />
              {b.title}
            </div>
          ))}
        </div>
      </section>

      {/* Wide Open Plain Land Meadow (7-day interactive plots) */}
      <section className="grolan-card overflow-hidden">
        <div className="relative w-full" style={{ minHeight: '280px' }}>
          {/* Open sky + sun + distant soft plain hills */}
          <div
            className="absolute inset-0"
            style={{
              background: theme.isDark
                ? 'linear-gradient(180deg, #1b2845 0%, #243e5c 52%, #294d3b 52%, #1f3c2d 100%)'
                : 'linear-gradient(180deg, #d7efff 0%, #edf9f5 58%, #9bd18a 58%, #7cb86e 100%)',
            }}
          />
          {/* Subtle rolling plain horizon SVG */}
          <svg
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            className="absolute inset-x-0 bottom-[38%] w-full h-24 pointer-events-none"
            aria-hidden="true"
          >
            <path
              d="M 0 85 Q 240 42 520 76 T 1020 50 L 1200 66 L 1200 120 L 0 120 Z"
              fill={theme.isDark ? '#274a38' : '#b2dda0'}
            />
            <path
              d="M 0 98 Q 360 66 720 96 T 1200 84 L 1200 120 L 0 120 Z"
              fill={theme.isDark ? '#294d3b' : '#9bd18a'}
            />
          </svg>
          {/* Floating warm sun */}
          <div
            className="pointer-events-none absolute right-10 top-6 w-14 h-14 rounded-full"
            style={{
              background: theme.isDark
                ? 'radial-gradient(circle, #fef3c7 0%, rgba(254,243,199,0.2) 70%)'
                : 'radial-gradient(circle, #fff3a1 0%, #ffd447 68%, rgba(255,212,71,0) 100%)',
              opacity: theme.isDark ? 0.85 : 0.95,
            }}
          />

          {/* Plot label bar */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
            <span
              className="px-3 py-1 rounded-full text-[11.5px] font-medium backdrop-blur-sm"
              style={{
                background: theme.isDark ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.75)',
                color: theme.textPrimary,
              }}
            >
              Tap any day on the plain to grow or swap its plant
            </span>
            <span
              className="px-3 py-1 rounded-full text-[11.5px] font-medium backdrop-blur-sm tabular-nums"
              style={{
                background: theme.isDark ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.75)',
                color: theme.textPrimary,
              }}
            >
              {activeDay.short}: {activeDay.variety.name} · {activeDay.hours.toFixed(1)}h
            </span>
          </div>

          {/* 7 Plants resting straight on the open grass land */}
          <div className="relative z-10 grid grid-cols-7 gap-1 sm:gap-3 px-2 sm:px-6 pt-12 pb-6 items-end">
            {weekDays.map((day) => {
              const selected = day.key === activeDay.key;
              return (
                <button
                  key={day.key}
                  type="button"
                  onClick={() => {
                    setSelectedDayKey(day.key);
                    playChime('clay', data.settings.soundEnabled);
                  }}
                  className={`flex flex-col items-center justify-end cursor-pointer transition-transform hover:-translate-y-1 rounded-2xl pb-1.5 pt-1 ${
                    selected ? 'ring-2 ring-white/90 bg-white/18 backdrop-blur-[2px]' : ''
                  }`}
                >
                  <CatalogPlant
                    variety={day.variety}
                    hours={day.hours}
                    className="w-12 h-16 sm:w-24 sm:h-28 drop-shadow-sm"
                  />
                  <span
                    className="mt-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold leading-none whitespace-nowrap"
                    style={{
                      background: day.isToday ? '#18181b' : 'rgba(255,255,255,0.82)',
                      color: day.isToday ? '#ffffff' : '#18181b',
                    }}
                  >
                    {day.short}
                  </span>
                  <span className="text-[10px] font-semibold text-white drop-shadow-sm mt-1 tabular-nums">
                    {day.hours.toFixed(1)}h
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Selected Day Plot Controls + Focus Timer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-7 grolan-card p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-6">
          <div
            className="w-40 h-44 rounded-3xl flex items-center justify-center shrink-0"
            style={{
              background: theme.isDark
                ? 'radial-gradient(circle at 50% 35%, rgba(95,191,134,0.22), rgba(20,30,54,0.65))'
                : 'radial-gradient(circle at 50% 30%, #fff7cc 0%, #dcf5e3 100%)',
            }}
          >
            <CatalogPlant variety={activeDay.variety} hours={activeDay.hours} className="w-32 h-36" />
          </div>

          <div className="flex-1 text-center sm:text-left space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
              <Sparkles className="w-3.5 h-3.5" />
              {activeDay.variety.family} · Stage {activeStage + 1}/6 ({STAGE_LABELS[activeStage]})
            </div>
            <h2 className="text-[24px] font-medium leading-tight" style={{ color: theme.textPrimary }}>
              {activeDay.variety.name}
            </h2>
            <p className="text-[13px] tabular-nums" style={{ color: theme.textSecondary }}>
              {activeDay.label} · {activeDay.hours.toFixed(1)}h logged
              {activeDay.hours < 5 ? ` · ${(5 - activeDay.hours).toFixed(1)}h more to Sanctuary` : ' · Full Sanctuary reached!'}
            </p>

            {/* Step study hours */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1.5">
              <button
                type="button"
                onClick={() => adjustStudyHours(activeDay.key, -0.5)}
                className="w-10 h-10 rounded-full flex items-center justify-center border cursor-pointer clay-pill"
                style={{ background: theme.subtleBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
                aria-label="Remove half hour"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  adjustStudyHours(activeDay.key, 0.5);
                  playChime('seed', data.settings.soundEnabled);
                }}
                className="px-4 h-10 rounded-full text-[12.5px] font-semibold border cursor-pointer clay-pill"
                style={{ background: theme.subtleBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
              >
                +0.5h
              </button>
              <button
                type="button"
                onClick={() => {
                  adjustStudyHours(activeDay.key, 1);
                  playChime('seed', data.settings.soundEnabled);
                }}
                className="px-4 h-10 rounded-full text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer text-white clay-pill"
                style={{ background: '#168058' }}
              >
                <Plus className="w-3.5 h-3.5" /> Grow +1h
              </button>
            </div>
          </div>
        </section>

        {/* Focus Timer with custom hours/mins */}
        <section className="lg:col-span-5 grolan-card p-5 sm:p-6 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[17px] font-medium flex items-center gap-2" style={{ color: theme.textPrimary }}>
              <Timer className="w-4 h-4 text-emerald-600" />
              Garden Timer
            </h2>
            <div className="flex items-center gap-1 flex-wrap">
              {PRESETS.map((p) => {
                const active = durationSec === p.sec && !customOpen;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => choosePreset(p.sec)}
                    className="px-2 py-1 rounded-full text-[10.5px] font-semibold cursor-pointer tabular-nums"
                    style={{
                      background: active ? '#18181b' : theme.subtleBg,
                      color: active ? '#ffffff' : theme.textSecondary,
                    }}
                  >
                    {p.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setCustomOpen((o) => !o)}
                className="px-2 py-1 rounded-full text-[10.5px] font-semibold cursor-pointer"
                style={{
                  background: customOpen ? '#18181b' : theme.subtleBg,
                  color: customOpen ? '#ffffff' : theme.textSecondary,
                }}
              >
                Custom
              </button>
            </div>
          </div>

          {customOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const total = Math.max(0, Number(customHrs) || 0) * 3600 + Math.max(0, Number(customMin) || 0) * 60;
                if (total >= 60) choosePreset(Math.min(12 * 3600, total));
              }}
              className="flex items-center justify-center gap-1.5 text-[12px] py-1.5 rounded-2xl"
              style={{ background: theme.subtleBg, color: theme.textPrimary }}
            >
              <input
                type="number"
                min="0"
                max="12"
                value={customHrs}
                onChange={(e) => setCustomHrs(e.target.value)}
                className="w-12 rounded-lg px-2 py-1 text-center border outline-none tabular-nums"
                style={{ background: theme.inputBg, borderColor: theme.subtleBorder }}
              />
              <span>h</span>
              <input
                type="number"
                min="0"
                max="59"
                value={customMin}
                onChange={(e) => setCustomMin(e.target.value)}
                className="w-12 rounded-lg px-2 py-1 text-center border outline-none tabular-nums"
                style={{ background: theme.inputBg, borderColor: theme.subtleBorder }}
              />
              <span>m</span>
              <button type="submit" className="px-3 py-1 rounded-lg bg-[#18181b] text-white text-[11px] font-semibold cursor-pointer">
                Set
              </button>
            </form>
          )}

          <div className="flex justify-center">
            <svg viewBox="0 0 144 144" className="w-32 h-32">
              <circle cx="72" cy="72" r={ringRadius} fill="none" stroke={theme.subtleBorder} strokeWidth="9" />
              <motion.circle
                cx="72"
                cy="72"
                r={ringRadius}
                fill="none"
                stroke="#16a34a"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                initial={false}
                animate={{ strokeDashoffset: ringCirc * (1 - timerPct) }}
                transition={{ duration: 0.4 }}
                transform="rotate(-90 72 72)"
              />
              <text
                x="72"
                y="78"
                textAnchor="middle"
                fontSize={secondsLeft >= 3600 ? '18' : '22'}
                fontWeight="600"
                fill={theme.textPrimary}
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {formatClock(secondsLeft)}
              </text>
            </svg>
          </div>

          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="px-5 py-2 rounded-full text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer text-white clay-pill"
              style={{ background: '#168058' }}
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {running ? 'Pause' : 'Start Focus'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(durationSec);
              }}
              className="px-3.5 py-2 rounded-full text-[12px] font-medium border flex items-center gap-1.5 cursor-pointer"
              style={{ background: theme.subtleBg, borderColor: theme.subtleBorder, color: theme.textSecondary }}
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </section>
      </div>

      {/* 5-Hour Distinct Growth Evolution Strip for Active Variety */}
      <section className="grolan-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-medium flex items-center gap-2" style={{ color: theme.textPrimary }}>
              <Sparkles className="w-4 h-4 text-amber-500" />
              Growth Evolution · {activeDay.variety.name}
            </h2>
            <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
              Every single variety transforms through 6 distinct stages from seed (0h) to radiant sanctuary (5h+).
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 tabular-nums">
            Unlocked {activeStage + 1} / 6
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {STAGE_HOURS_HINTS.map((hrs, idx) => {
            const unlocked = activeDay.hours >= hrs;
            const current = activeStage === idx;
            return (
              <div
                key={hrs}
                className={`rounded-3xl p-3 flex flex-col items-center text-center transition-all border ${
                  current ? 'ring-2 ring-emerald-500 scale-[1.03]' : ''
                }`}
                style={{
                  background: unlocked
                    ? theme.isDark
                      ? 'rgba(16, 185, 129, 0.18)'
                      : 'linear-gradient(160deg, rgba(255,255,255,0.88) 0%, rgba(220,252,231,0.78) 100%)'
                    : theme.subtleBg,
                  borderColor: current ? '#10b981' : theme.subtleBorder,
                  opacity: unlocked ? 1 : 0.62,
                }}
              >
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-semibold tabular-nums mb-1"
                  style={{
                    background: current ? '#10b981' : unlocked ? 'rgba(16,185,129,0.2)' : 'rgba(100,116,139,0.16)',
                    color: current ? '#ffffff' : theme.textPrimary,
                  }}
                >
                  {hrs === 5 ? '5h+' : `${hrs}h`}
                </span>
                <CatalogPlant variety={activeDay.variety} hours={hrs} className="w-20 h-22" />
                <span className="text-[11.5px] font-semibold mt-1" style={{ color: theme.textPrimary }}>
                  {STAGE_LABELS[idx]}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 100-Variety Botanical Catalog */}
      <section className="grolan-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[19px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
              <Sprout className="w-4.5 h-4.5 text-emerald-600" />
              Plant & tree nursery ({PLANT_CATALOG.length} varieties)
            </h2>
            <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
              Choose any variety to plant on <strong>{activeDay.short}</strong>. Showing {filteredCatalog.length} of {PLANT_CATALOG.length}.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: theme.textMuted }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sakura, pine, bamboo..."
              className="w-full rounded-full pl-9 pr-4 py-2 text-[12.5px] border outline-none"
              style={{ background: theme.inputBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
            />
          </div>
        </div>

        {/* Family filter pills */}
        <div className="flex flex-wrap gap-1.5">
          {PLANT_FAMILIES.map((fam) => {
            const active = familyFilter === fam;
            return (
              <button
                key={fam}
                type="button"
                onClick={() => setFamilyFilter(fam)}
                className="px-3 py-1 rounded-full text-[11.5px] font-medium cursor-pointer transition-all"
                style={{
                  background: active ? '#18181b' : theme.subtleBg,
                  color: active ? '#ffffff' : theme.textSecondary,
                }}
              >
                {fam}
              </button>
            );
          })}
        </div>

        {/* Responsive grid of varieties */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
          {filteredCatalog.map((variety) => {
            const equipped = activeDay.variety.id === variety.id;
            return (
              <button
                key={variety.id}
                type="button"
                onClick={() => plantVarietyOnDay(variety)}
                className={`rounded-2xl p-2.5 flex flex-col items-center text-center cursor-pointer transition-all hover:-translate-y-0.5 border ${
                  equipped ? 'ring-2 ring-emerald-500' : ''
                }`}
                style={{
                  background: equipped
                    ? theme.isDark
                      ? 'rgba(16,185,129,0.2)'
                      : '#e7f8ee'
                    : theme.subtleBg,
                  borderColor: equipped ? '#10b981' : theme.subtleBorder,
                }}
              >
                <CatalogPlant variety={variety} hours={5} className="w-14 h-16" />
                <span className="text-[11.5px] font-medium leading-tight mt-1 line-clamp-1" style={{ color: theme.textPrimary }}>
                  {variety.name}
                </span>
                <span className="text-[10px]" style={{ color: theme.textMuted }}>
                  {variety.family}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Missed-Day "Use Rest Pass?" Prompt Modal */}
      <AnimatePresence>
        {progress.pendingMissedPrompt && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="grolan-card max-w-sm w-full p-6 text-center space-y-4"
            >
              <div className="w-16 h-16 mx-auto rounded-3xl flex items-center justify-center text-white shadow-lg" style={{ background: 'linear-gradient(135deg, #ec4899, #9333ea)' }}>
                <Ticket className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-semibold" style={{ color: theme.textPrimary }}>Use a Rest Pass?</h3>
              <p className="text-sm" style={{ color: theme.textMuted }}>
                You missed a study day! Spend 1 Rest Pass ({progress.restPasses} left) to protect your streak and enjoy guilt-free rest.
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = skipRestPass(todayKey);
                    setProgress(next);
                  }}
                  className="flex-1 py-2.5 rounded-full text-xs font-medium cursor-pointer"
                  style={{ background: theme.subtleBg, color: theme.textSecondary }}
                >
                  Save Pass
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = useRestPass(todayKey);
                    setProgress(next);
                    setRelaxModalOpen(true);
                    triggerReaction('rest', 'Have fun & recharge — streak protected!');
                  }}
                  className="flex-1 py-2.5 rounded-full text-xs font-semibold text-white cursor-pointer"
                  style={{ background: 'linear-gradient(135deg, #ec4899, #9333ea)' }}
                >
                  Use Rest Pass
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Relaxing Rest Pass Celebration Modal */}
      <AnimatePresence>
        {relaxModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setRelaxModalOpen(false)}
            className="fixed inset-0 z-[95] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-sm w-full rounded-[32px] p-7 text-center text-white space-y-4 shadow-2xl relative overflow-hidden"
              style={{ background: 'linear-gradient(155deg, #38bdf8 0%, #818cf8 50%, #f472b6 100%)' }}
            >
              <button
                type="button"
                onClick={() => setRelaxModalOpen(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/25 flex items-center justify-center cursor-pointer"
                aria-label="Close rest pass"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex items-center justify-center gap-3 py-2">
                <Cloud className="w-10 h-10 opacity-90 animate-bob" />
                <Coffee className="w-12 h-12" />
                <Cloud className="w-9 h-9 opacity-80 animate-bob" style={{ animationDelay: '0.6s' }} />
              </div>
              <h3 className="text-2xl font-semibold">Have fun &amp; recharge!</h3>
              <p className="text-sm opacity-90">
                Every 7-day continuous study streak earns +1 Rest Pass. Take a breath, sip warm tea, and keep your momentum bright.
              </p>
              <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/25 text-sm font-semibold">
                <Ticket className="w-4 h-4" /> {progress.restPasses} Rest Pass{progress.restPasses === 1 ? '' : 'es'} ready
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
