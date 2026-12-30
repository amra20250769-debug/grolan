import { FormEvent, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Award,
  Check,
  CheckCircle2,
  Compass,
  Edit3,
  Flame,
  Flag,
  ImagePlus,
  LayoutGrid,
  MapPin,
  Minus,
  Palette,
  Plane,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { addDays, formatShortDate } from '../lib/dates';
import { SkyThemeConfig } from '../lib/skyTheme';
import { PlanItem, PlanStatus } from '../types/planner';
import { SummitTrail } from '../components/illustrations/SummitTrail';
import { InteractiveBuddy } from '../components/illustrations/InteractiveBuddy';
import { GoalsPeakMascot } from '../components/illustrations/DashboardMascots';
import { DotMatrix } from '../components/ui/DotMatrix';
import { playChime } from '../lib/sound';
import { launchConfetti } from '../lib/confetti';

interface PlansPageProps {
  theme: SkyThemeConfig;
}

type GoalsTab = 'overview' | 'milestones' | 'vision' | 'trips' | 'completed';

interface VisionCard {
  id: string;
  title: string;
  note: string;
  tag: string;
  target: string;
  mood: 'blue' | 'pink' | 'green' | 'orange' | 'purple';
  boardId?: string;
  imageDataUrl?: string;
  customBg?: string;
}

interface VisionBoard {
  id: string;
  name: string;
}

interface TripDream {
  id: string;
  destination: string;
  date: string;
  budget: number;
  note: string;
  mood: 'blue' | 'teal' | 'orange' | 'pink';
}

const TABS: { id: GoalsTab; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'milestones', label: 'Milestones', icon: CheckCircle2 },
  { id: 'vision', label: 'Vision Board', icon: Sparkles },
  { id: 'trips', label: 'Trips & Dreams', icon: Plane },
  { id: 'completed', label: 'Completed', icon: Trophy },
];

const MILESTONE_CHECK_KEY = 'grolan-plan-milestones-v1';
const VISION_CARDS_KEY = 'grolan-vision-board-v1';
const VISION_BOARDS_KEY = 'grolan-vision-boards-v1';
const TRIPS_KEY = 'grolan-trips-dreams-v1';

const DEFAULT_VISION_BOARDS: VisionBoard[] = [{ id: 'main', name: 'Main Board' }];

const MOOD_STYLES: Record<string, string> = {
  blue: 'clay-matte-blue',
  green: 'clay-matte-green',
  orange: 'clay-matte-orange',
  purple: 'clay-matte-purple',
  pink: 'clay-matte-pink',
  teal: 'clay-matte-teal',
};

const DEFAULT_VISION: VisionCard[] = [];

const DEFAULT_TRIPS: TripDream[] = [];

/** Circular dotted orbital progress ring (zero plain progress bars!) */
function DottedOrbitalRing({
  percent,
  color,
  size = 86,
  isDark,
}: {
  percent: number;
  color: string;
  size?: number;
  isDark: boolean;
}) {
  const dots = 24;
  const r = size * 0.4;
  const cx = size / 2;
  const cy = size / 2;
  const lit = Math.round((Math.max(0, Math.min(100, percent)) / 100) * dots);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      {Array.from({ length: dots }, (_, i) => {
        const angle = (i / dots) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        const active = i < lit;
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={active ? 3.2 : 2.2}
            fill={active ? color : isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.12)'}
            className="transition-all duration-300"
          />
        );
      })}
      <text
        x={cx}
        y={cy + 5}
        textAnchor="middle"
        fontSize={size * 0.21}
        fontWeight="700"
        fill={isDark ? '#f8fafc' : '#18181b'}
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {Math.round(percent)}%
      </text>
    </svg>
  );
}

/** Interactive 10-stone constellation trail for adjusting progress without range sliders */
function SteppingStones({
  progress,
  color,
  isDark,
  onPick,
}: {
  progress: number;
  color: string;
  isDark: boolean;
  onPick: (pct: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-1 py-1" role="group" aria-label="Goal stepping stones">
      {Array.from({ length: 10 }, (_, idx) => {
        const pct = (idx + 1) * 10;
        const reached = progress >= pct;
        return (
          <button
            key={pct}
            type="button"
            onClick={() => onPick(pct === progress ? Math.max(0, pct - 10) : pct)}
            title={`Set to ${pct}%`}
            className="group relative flex-1 flex items-center justify-center py-1 cursor-pointer"
          >
            <span
              className={`block rounded-full transition-all duration-200 ${
                reached ? 'w-3.5 h-3.5 scale-105 shadow-sm' : 'w-2.5 h-2.5 opacity-60 group-hover:scale-125 group-hover:opacity-100'
              }`}
              style={{
                background: reached ? color : isDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.14)',
                boxShadow: reached ? `0 0 0 3px ${color}28` : undefined,
              }}
            />
          </button>
        );
      })}
    </div>
  );
}

const RING_COLORS = ['#3b82f6', '#10b981', '#f97316', '#8b5cf6', '#ec4899'];

function daysUntil(dateKey: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 0;
  return Math.max(0, Math.round((target.getTime() - now.getTime()) / 86400000));
}

export function PlansPage({ theme }: PlansPageProps) {
  const { data, todayKey, addPlan, updatePlan, deletePlan, setActivePage, showToast } = usePlanner();
  const [activeTab, setActiveTab] = useState<GoalsTab>('overview');
  const [stageFilter, setStageFilter] = useState<'all' | PlanStatus>('all');

  // Persisted extras for milestone checkoffs, vision board & trips
  const [checkedMilestones, setCheckedMilestones] = useState<Record<string, number[]>>(() => {
    try {
      const raw = localStorage.getItem(MILESTONE_CHECK_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {};
  });

  const [visionCards, setVisionCards] = useState<VisionCard[]>(() => {
    try {
      const raw = localStorage.getItem(VISION_CARDS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return DEFAULT_VISION;
  });

  const [visionBoards, setVisionBoards] = useState<VisionBoard[]>(() => {
    try {
      const raw = localStorage.getItem(VISION_BOARDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_VISION_BOARDS;
  });
  const [activeBoardId, setActiveBoardId] = useState<string>('main');
  const [newBoardName, setNewBoardName] = useState('');
  const [addingBoard, setAddingBoard] = useState(false);

  const [trips, setTrips] = useState<TripDream[]>(() => {
    try {
      const raw = localStorage.getItem(TRIPS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return DEFAULT_TRIPS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(MILESTONE_CHECK_KEY, JSON.stringify(checkedMilestones));
    } catch {
      // ignore
    }
  }, [checkedMilestones]);

  useEffect(() => {
    try {
      localStorage.setItem(VISION_CARDS_KEY, JSON.stringify(visionCards));
    } catch {
      // ignore
    }
  }, [visionCards]);

  useEffect(() => {
    try {
      localStorage.setItem(VISION_BOARDS_KEY, JSON.stringify(visionBoards));
    } catch {
      // ignore
    }
  }, [visionBoards]);

  useEffect(() => {
    try {
      localStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
    } catch {
      // ignore
    }
  }, [trips]);

  // Goal create/edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Personal');
  const [dueDate, setDueDate] = useState(addDays(todayKey, 21));
  const [milestoneText, setMilestoneText] = useState('');
  const [notes, setNotes] = useState('');

  // Vision modal state
  const [visionModal, setVisionModal] = useState(false);
  const [vTitle, setVTitle] = useState('');
  const [vNote, setVNote] = useState('');
  const [vTag, setVTag] = useState('Dream');
  const [vTarget, setVTarget] = useState('This year');
  const [vMood, setVMood] = useState<VisionCard['mood']>('pink');
  const [vImage, setVImage] = useState('');
  const [vCustomBg, setVCustomBg] = useState('');
  const [vBoardId, setVBoardId] = useState('main');

  // Trip modal state
  const [tripModal, setTripModal] = useState(false);
  const [trDest, setTrDest] = useState('');
  const [trDate, setTrDate] = useState(addDays(todayKey, 90));
  const [trBudget, setTrBudget] = useState('1500');
  const [trNote, setTrNote] = useState('');
  const [trMood, setTrMood] = useState<TripDream['mood']>('teal');

  // Inline milestone add state
  const [newMsByPlan, setNewMsByPlan] = useState<Record<string, string>>({});

  // Stats
  const activePlans = useMemo(() => data.plans.filter((p) => p.status !== 'completed'), [data.plans]);
  const completedPlans = useMemo(() => data.plans.filter((p) => p.status === 'completed'), [data.plans]);
  const avgAltitude = useMemo(
    () => (data.plans.length ? Math.round(data.plans.reduce((a, p) => a + p.progress, 0) / data.plans.length) : 0),
    [data.plans]
  );
  const totalMilestonesDone = useMemo(
    () =>
      data.plans.reduce((sum, p) => {
        const done = (checkedMilestones[p.id] || []).filter((i) => i < p.milestones.length).length;
        return sum + (p.status === 'completed' ? p.milestones.length : done);
      }, 0),
    [data.plans, checkedMilestones]
  );
  const savingsTotal = useMemo(() => data.savingsLog.reduce((a, s) => a + s.amount, 0), [data.savingsLog]);

  const filteredOverview = useMemo(() => {
    if (stageFilter === 'all') return data.plans;
    return data.plans.filter((p) => p.status === stageFilter);
  }, [data.plans, stageFilter]);

  const openNewGoal = () => {
    setEditingPlanId(null);
    setTitle('');
    setCategory('Personal');
    setDueDate(addDays(todayKey, 21));
    setMilestoneText('');
    setNotes('');
    setModalOpen(true);
  };

  const openEditGoal = (plan: PlanItem) => {
    setEditingPlanId(plan.id);
    setTitle(plan.title);
    setCategory(plan.category);
    setDueDate(plan.dueDate);
    setMilestoneText(plan.milestones.join('\n'));
    setNotes(plan.notes);
    setModalOpen(true);
  };

  const handleSaveGoal = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const milestones = milestoneText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);

    if (editingPlanId) {
      updatePlan(editingPlanId, {
        title: title.trim(),
        category: category.trim() || 'Personal',
        dueDate,
        milestones,
        notes: notes.trim(),
      });
      showToast('Updated goal');
    } else {
      addPlan({
        title: title.trim(),
        category: category.trim() || 'Personal',
        status: 'idea',
        dueDate,
        progress: 0,
        milestones,
        notes: notes.trim(),
      });
      showToast('Planted new goal!');
    }
    playChime('clay', data.settings.soundEnabled);
    setModalOpen(false);
  };

  const setGoalProgress = (plan: PlanItem, next: number) => {
    const clamped = Math.max(0, Math.min(100, next));
    const status: PlanStatus = clamped >= 100 ? 'completed' : clamped > 0 ? 'in_progress' : 'idea';
    updatePlan(plan.id, { progress: clamped, status });
    if (clamped >= 100 && plan.progress < 100) {
      playChime('complete', data.settings.soundEnabled);
      launchConfetti(60);
      showToast(`Summited "${plan.title}"!`);
    } else {
      playChime('clay', data.settings.soundEnabled);
    }
  };

  const toggleMilestone = (plan: PlanItem, idx: number) => {
    const current = checkedMilestones[plan.id] || [];
    const exists = current.includes(idx);
    const nextList = exists ? current.filter((i) => i !== idx) : [...current, idx];
    setCheckedMilestones((prev) => ({ ...prev, [plan.id]: nextList }));

    if (plan.milestones.length > 0) {
      const pct = Math.round((nextList.filter((i) => i < plan.milestones.length).length / plan.milestones.length) * 100);
      setGoalProgress(plan, pct);
    }
  };

  const addMilestoneInline = (plan: PlanItem) => {
    const val = (newMsByPlan[plan.id] || '').trim();
    if (!val) return;
    updatePlan(plan.id, { milestones: [...plan.milestones, val] });
    setNewMsByPlan((prev) => ({ ...prev, [plan.id]: '' }));
    playChime('clay', data.settings.soundEnabled);
    showToast('Added milestone');
  };

  const compressVisionImage = (file: File | null, onDone: (dataUrl: string) => void) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      showToast('Image must be under 6MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 680;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        onDone(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleVisionPaste = (e: React.ClipboardEvent) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imgItem = items.find((it) => it.type.startsWith('image/'));
    if (!imgItem) return;
    const file = imgItem.getAsFile();
    if (!file) return;
    e.preventDefault();
    compressVisionImage(file, (url) => {
      setVImage(url);
      if (!visionModal) {
        setVBoardId(activeBoardId);
        setVisionModal(true);
      }
      showToast('Pasted image into vision card');
    });
  };

  const handleCreateBoard = (e: FormEvent) => {
    e.preventDefault();
    const name = newBoardName.trim();
    if (!name) return;
    const id = `vb-${Date.now()}`;
    setVisionBoards((prev) => [...prev, { id, name }]);
    setActiveBoardId(id);
    setVBoardId(id);
    setNewBoardName('');
    setAddingBoard(false);
    playChime('clay', data.settings.soundEnabled);
    showToast(`Created board "${name}"`);
  };

  const handleDeleteBoard = (id: string) => {
    if (visionBoards.length <= 1) return;
    const remaining = visionBoards.filter((b) => b.id !== id);
    setVisionBoards(remaining);
    setVisionCards((prev) => prev.filter((c) => (c.boardId || 'main') !== id));
    if (activeBoardId === id) setActiveBoardId(remaining[0].id);
    showToast('Removed vision board');
  };

  const handleSaveVision = (e: FormEvent) => {
    e.preventDefault();
    if (!vTitle.trim()) return;
    const targetBoard = visionBoards.some((b) => b.id === vBoardId) ? vBoardId : activeBoardId;
    setVisionCards((prev) => [
      {
        id: `v-${Date.now()}`,
        title: vTitle.trim(),
        note: vNote.trim() || 'Imagine it vividly and move one small step closer.',
        tag: vTag.trim() || 'Dream',
        target: vTarget.trim() || 'This year',
        mood: vMood,
        boardId: targetBoard,
        imageDataUrl: vImage || undefined,
        customBg: vCustomBg || undefined,
      },
      ...prev,
    ]);
    setActiveBoardId(targetBoard);
    setVTitle('');
    setVNote('');
    setVImage('');
    setVCustomBg('');
    setVisionModal(false);
    playChime('complete', data.settings.soundEnabled);
    showToast('Pinned to Vision Board');
  };

  const handleSaveTrip = (e: FormEvent) => {
    e.preventDefault();
    if (!trDest.trim()) return;
    setTrips((prev) => [
      {
        id: `tr-${Date.now()}`,
        destination: trDest.trim(),
        date: trDate,
        budget: Math.max(100, Number(trBudget) || 1000),
        note: trNote.trim() || 'Slow mornings, good food, bright photos.',
        mood: trMood,
      },
      ...prev,
    ]);
    setTrDest('');
    setTrNote('');
    setTripModal(false);
    playChime('seed', data.settings.soundEnabled);
    showToast('Added dream trip');
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Expressive Header with Interactive Mascot */}
      <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
        <div className="flex items-center gap-3.5">
          <div>
            <h1
              className="text-[38px] sm:text-[46px] font-light tracking-[-0.03em] leading-[1.04]"
              style={{ color: theme.textPrimary }}
            >
              Plans & Goals
            </h1>
            <p className="text-[14px] mt-1" style={{ color: theme.textSecondary }}>
              Shape big dreams with orbital rings, stepping stones, and a living vision board.
            </p>
          </div>
          <div className="hidden sm:block shrink-0">
            <InteractiveBuddy messages={['Reach higher!', 'Step by step!', 'You got this!', 'Summit awaits!']}>
              <GoalsPeakMascot className="w-14 h-14 drop-shadow-md" />
            </InteractiveBuddy>
          </div>
        </div>

        <button
          type="button"
          onClick={openNewGoal}
          className="px-5 py-2.5 rounded-full text-[13px] font-semibold flex items-center gap-2 cursor-pointer clay-pill text-white"
          style={{ background: '#18181b' }}
        >
          <Plus className="w-4 h-4" /> New goal
        </button>
      </div>

      {/* 4 Vibrant Satin Matte Clay Hero Tiles (no plain progress bars!) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="clay-tile clay-matte-blue p-5 text-white min-h-[152px] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium flex items-center gap-1.5 opacity-95">
              <Compass className="w-4 h-4" /> Active
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/22 backdrop-blur-sm">
              Climbing
            </span>
          </div>
          <div className="flex items-end justify-between gap-2 mt-2">
            <div>
              <DotMatrix value={activePlans.length} dotSize={4.2} gap={2.2} color="#ffffff" />
              <div className="text-[12px] opacity-90 mt-1.5">goals in motion</div>
            </div>
            <Flag className="w-8 h-8 opacity-35" />
          </div>
        </div>

        <div className="clay-tile clay-matte-green p-5 text-white min-h-[152px] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium flex items-center gap-1.5 opacity-95">
              <CheckCircle2 className="w-4 h-4" /> Milestones
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/22 backdrop-blur-sm">
              Hit
            </span>
          </div>
          <div className="flex items-end justify-between gap-2 mt-2">
            <div>
              <DotMatrix value={totalMilestonesDone} dotSize={4.2} gap={2.2} color="#ffffff" />
              <div className="text-[12px] opacity-90 mt-1.5">steps checked off</div>
            </div>
            {/* Mini vertical stepped columns */}
            <div className="flex items-end gap-1 h-9 opacity-85" aria-hidden="true">
              {[14, 22, 18, 30, 26].map((h, idx) => (
                <span
                  key={idx}
                  className="w-2 rounded-t-sm"
                  style={{ height: `${h}px`, background: idx === 3 ? '#ffffff' : 'rgba(255,255,255,0.42)' }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="clay-tile clay-matte-orange p-5 text-white min-h-[152px] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium flex items-center gap-1.5 opacity-95">
              <Plane className="w-4 h-4" /> Trips
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/22 backdrop-blur-sm">
              Dreams
            </span>
          </div>
          <div className="flex items-end justify-between gap-2 mt-2">
            <div>
              <DotMatrix value={trips.length} dotSize={4.2} gap={2.2} color="#ffffff" />
              <div className="text-[12px] opacity-90 mt-1.5">destinations saved</div>
            </div>
            <div className="flex items-center gap-1 opacity-85" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <span
                  key={i}
                  className="w-2.5 h-5 rounded-sm"
                  style={{ background: i < Math.min(5, trips.length) ? '#ffffff' : 'rgba(255,255,255,0.34)' }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="clay-tile clay-matte-purple p-5 text-white min-h-[152px] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium flex items-center gap-1.5 opacity-95">
              <Flame className="w-4 h-4" /> Altitude
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/22 backdrop-blur-sm">
              {completedPlans.length} done
            </span>
          </div>
          <div className="flex items-end justify-between gap-2 mt-2">
            <div>
              <DotMatrix value={`${avgAltitude}%`} dotSize={3.6} gap={2} color="#ffffff" />
              <div className="text-[12px] opacity-90 mt-1.5">average summit climb</div>
            </div>
            <Award className="w-8 h-8 opacity-40" />
          </div>
        </div>
      </div>

      {/* Smooth iOS Segmented Pill Tab Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div
          className="inline-flex items-center gap-1 p-1.5 rounded-full sunny-glass-subtle overflow-x-auto max-w-full"
          role="tablist"
          aria-label="Goals sections"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  playChime('clay', data.settings.soundEnabled);
                }}
                className="relative px-4 py-2 rounded-full text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                style={{
                  color: active ? '#ffffff' : theme.textSecondary,
                }}
              >
                {active && (
                  <motion.span
                    layoutId="goals-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full shadow-md"
                    style={{ background: '#18181b' }}
                  />
                )}
                <Icon className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'vision' && (
          <button
            type="button"
            onClick={() => {
              setVBoardId(activeBoardId);
              setVisionModal(true);
            }}
            className="px-4 py-2 rounded-full text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer text-white clay-pill"
            style={{ background: '#7c3aed' }}
          >
            <Plus className="w-3.5 h-3.5" /> Pin vision
          </button>
        )}
        {activeTab === 'trips' && (
          <button
            type="button"
            onClick={() => setTripModal(true)}
            className="px-4 py-2 rounded-full text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer text-white clay-pill"
            style={{ background: '#0e7490' }}
          >
            <Plus className="w-3.5 h-3.5" /> Add trip
          </button>
        )}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-5"
          >
            {/* Interactive Summit Trail */}
            <SummitTrail
              plans={data.plans}
              theme={theme}
              onSelectPlan={(plan) => {
                setGoalProgress(plan, plan.progress + 10);
                if (plan.progress + 10 < 100) {
                  showToast(`Climbed "${plan.title}" to ${Math.min(100, plan.progress + 10)}%`);
                }
              }}
            />

            {/* Stage Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: `All (${data.plans.length})` },
                  { id: 'idea', label: `Ideas (${data.plans.filter((p) => p.status === 'idea').length})` },
                  { id: 'in_progress', label: `In Progress (${data.plans.filter((p) => p.status === 'in_progress').length})` },
                  { id: 'completed', label: `Completed (${completedPlans.length})` },
                ] as const
              ).map((f) => {
                const active = stageFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStageFilter(f.id)}
                    className="px-3.5 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer clay-pill"
                    style={{
                      background: active ? '#18181b' : theme.subtleBg,
                      color: active ? '#ffffff' : theme.textSecondary,
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            {/* Orbital Ring Goal Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredOverview.map((plan, idx) => {
                const ringColor = RING_COLORS[idx % RING_COLORS.length];
                const doneCount = (checkedMilestones[plan.id] || []).filter((i) => i < plan.milestones.length).length;
                return (
                  <motion.article
                    key={plan.id}
                    layout
                    className="grolan-card p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start gap-4">
                      <DottedOrbitalRing
                        percent={plan.progress}
                        color={plan.status === 'completed' ? '#10b981' : ringColor}
                        isDark={theme.isDark}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold truncate"
                            style={{ background: `${ringColor}20`, color: theme.isDark ? '#f8fafc' : ringColor }}
                          >
                            {plan.category}
                          </span>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditGoal(plan)}
                              className="p-1.5 rounded-full opacity-60 hover:opacity-100 cursor-pointer"
                              style={{ color: theme.textSecondary }}
                              aria-label="Edit goal"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deletePlan(plan.id)}
                              className="p-1.5 rounded-full opacity-60 hover:opacity-100 cursor-pointer"
                              style={{ color: theme.textSecondary }}
                              aria-label="Delete goal"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <h3 className="text-[17px] font-semibold leading-snug mt-1.5" style={{ color: theme.textPrimary }}>
                          {plan.title}
                        </h3>
                        <p className="text-[11.5px] mt-1 tabular-nums" style={{ color: theme.textMuted }}>
                          Due {formatShortDate(plan.dueDate)} · {doneCount}/{plan.milestones.length} steps
                        </p>
                      </div>
                    </div>

                    {plan.notes && (
                      <p className="text-[12.5px] leading-relaxed line-clamp-2" style={{ color: theme.textSecondary }}>
                        {plan.notes}
                      </p>
                    )}

                    {/* Stepping-Stone Constellation Gauge */}
                    <div
                      className="rounded-2xl px-3 py-2"
                      style={{ background: theme.subtleBg, border: `1px solid ${theme.subtleBorder}` }}
                    >
                      <div className="flex items-center justify-between text-[10.5px] font-medium mb-0.5" style={{ color: theme.textMuted }}>
                        <span>Tap a stepping stone to climb</span>
                        <span className="tabular-nums">{plan.progress}%</span>
                      </div>
                      <SteppingStones
                        progress={plan.progress}
                        color={plan.status === 'completed' ? '#10b981' : ringColor}
                        isDark={theme.isDark}
                        onPick={(pct) => setGoalProgress(plan, pct)}
                      />
                    </div>

                    {/* Quick tactile controls */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setGoalProgress(plan, plan.progress - 10)}
                          className="w-8 h-8 rounded-full flex items-center justify-center sunny-glass-subtle cursor-pointer"
                          style={{ color: theme.textPrimary }}
                          aria-label="Decrease progress"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setGoalProgress(plan, plan.progress + 10)}
                          className="px-3 h-8 rounded-full text-[11.5px] font-semibold sunny-glass-subtle cursor-pointer"
                          style={{ color: theme.textPrimary }}
                        >
                          +10%
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setGoalProgress(plan, plan.status === 'completed' ? 50 : 100)}
                        className="px-3.5 h-8 rounded-full text-[11.5px] font-semibold flex items-center gap-1.5 cursor-pointer clay-pill text-white"
                        style={{ background: plan.status === 'completed' ? '#64748b' : '#10b981' }}
                      >
                        <Check className="w-3.5 h-3.5" />
                        {plan.status === 'completed' ? 'Reopen' : 'Complete'}
                      </button>
                    </div>
                  </motion.article>
                );
              })}

              {filteredOverview.length === 0 && (
                <div className="grolan-card p-10 md:col-span-2 xl:col-span-3 text-center space-y-2">
                  <p className="text-[15px] font-medium" style={{ color: theme.textPrimary }}>
                    No goals in this view yet
                  </p>
                  <button
                    type="button"
                    onClick={openNewGoal}
                    className="px-4 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer clay-pill"
                    style={{ background: '#18181b' }}
                  >
                    Create your first goal
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'milestones' && (
          <motion.div
            key="milestones"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-4"
          >
            {data.plans.map((plan, idx) => {
              const ringColor = RING_COLORS[idx % RING_COLORS.length];
              const doneArr = checkedMilestones[plan.id] || [];
              return (
                <section key={plan.id} className="grolan-card p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <DottedOrbitalRing percent={plan.progress} color={ringColor} size={64} isDark={theme.isDark} />
                      <div className="min-w-0">
                        <h3 className="text-[16px] font-semibold truncate" style={{ color: theme.textPrimary }}>
                          {plan.title}
                        </h3>
                        <p className="text-[11.5px]" style={{ color: theme.textMuted }}>
                          {plan.category} · {doneArr.filter((i) => i < plan.milestones.length).length}/{plan.milestones.length} done
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {plan.milestones.map((ms, mIdx) => {
                      const done = doneArr.includes(mIdx) || plan.status === 'completed';
                      return (
                        <button
                          key={mIdx}
                          type="button"
                          onClick={() => toggleMilestone(plan, mIdx)}
                          className="w-full rounded-2xl px-3.5 py-2.5 flex items-center gap-3 text-left cursor-pointer sunny-glass-subtle transition-all hover:scale-[1.01]"
                        >
                          <span
                            className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all"
                            style={{
                              background: done ? ringColor : 'transparent',
                              border: `2px solid ${done ? ringColor : theme.subtleBorder}`,
                            }}
                          >
                            {done && <Check className="w-3.5 h-3.5 text-white" />}
                          </span>
                          <span
                            className={`text-[13px] ${done ? 'line-through opacity-55' : 'font-medium'}`}
                            style={{ color: theme.textPrimary }}
                          >
                            {ms}
                          </span>
                        </button>
                      );
                    })}
                    {plan.milestones.length === 0 && (
                      <p className="text-[12px] py-2" style={{ color: theme.textMuted }}>
                        No milestones yet — add a quick step below.
                      </p>
                    )}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      addMilestoneInline(plan);
                    }}
                    className="flex items-center gap-2 pt-1"
                  >
                    <input
                      type="text"
                      value={newMsByPlan[plan.id] || ''}
                      onChange={(e) => setNewMsByPlan((prev) => ({ ...prev, [plan.id]: e.target.value }))}
                      placeholder="Add a milestone step..."
                      className="sunny-input flex-1 rounded-full px-3.5 py-2 text-[12.5px] outline-none"
                    />
                    <button
                      type="submit"
                      className="w-9 h-9 rounded-full flex items-center justify-center text-white cursor-pointer clay-pill shrink-0"
                      style={{ background: ringColor }}
                      aria-label="Add milestone"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </form>
                </section>
              );
            })}
          </motion.div>
        )}

        {activeTab === 'vision' && (
          <motion.div
            key="vision"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            onPaste={handleVisionPaste}
            className="space-y-4"
          >
            {/* Multiple Named Boards Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {visionBoards.map((board) => {
                  const active = board.id === activeBoardId;
                  const count = visionCards.filter((c) => (c.boardId || 'main') === board.id).length;
                  return (
                    <div key={board.id} className="flex items-center">
                      <button
                        type="button"
                        onClick={() => setActiveBoardId(board.id)}
                        className="px-3.5 py-1.5 rounded-full text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer clay-pill transition-all"
                        style={{
                          background: active ? '#7c3aed' : theme.subtleBg,
                          color: active ? '#ffffff' : theme.textSecondary,
                        }}
                      >
                        <span>{board.name}</span>
                        <span className={`text-[10.5px] ${active ? 'opacity-85' : 'opacity-60'}`}>{count}</span>
                      </button>
                      {visionBoards.length > 1 && board.id !== 'main' && active && (
                        <button
                          type="button"
                          onClick={() => handleDeleteBoard(board.id)}
                          aria-label={`Delete board ${board.name}`}
                          className="ml-1 p-1 rounded-full cursor-pointer opacity-70 hover:opacity-100"
                          style={{ color: theme.textMuted }}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
                {addingBoard ? (
                  <form onSubmit={handleCreateBoard} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      value={newBoardName}
                      onChange={(e) => setNewBoardName(e.target.value)}
                      placeholder="Board name..."
                      className="sunny-input rounded-full px-3 py-1 text-[12px] w-32 outline-none"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded-full text-[11.5px] font-semibold text-white cursor-pointer"
                      style={{ background: '#7c3aed' }}
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingBoard(false);
                        setNewBoardName('');
                      }}
                      className="p-1 cursor-pointer"
                      style={{ color: theme.textMuted }}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAddingBoard(true)}
                    className="px-3 py-1.5 rounded-full text-[12px] font-medium flex items-center gap-1 cursor-pointer border border-dashed"
                    style={{ borderColor: theme.subtleBorder, color: theme.textSecondary }}
                  >
                    <Plus className="w-3 h-3" /> New board
                  </button>
                )}
              </div>
              <span className="text-[11px]" style={{ color: theme.textMuted }}>
                Tip: Paste any image (Ctrl+V) directly onto this board
              </span>
            </div>

            {(() => {
              const boardCards = visionCards.filter((c) => (c.boardId || 'main') === activeBoardId);
              if (boardCards.length === 0) {
                return (
                  <div className="grolan-card p-8 text-center space-y-3">
                    <p className="text-[14px] font-medium" style={{ color: theme.textPrimary }}>
                      This vision board is empty
                    </p>
                    <p className="text-[12.5px]" style={{ color: theme.textMuted }}>
                      Pin a dream card, upload a photo, or press Ctrl+V to paste inspiration right here.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setVBoardId(activeBoardId);
                        setVisionModal(true);
                      }}
                      className="px-4 py-2 rounded-full text-[12.5px] font-semibold text-white cursor-pointer clay-pill inline-flex items-center gap-1.5"
                      style={{ background: '#7c3aed' }}
                    >
                      <Plus className="w-3.5 h-3.5" /> Pin first vision
                    </button>
                  </div>
                );
              }
              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {boardCards.map((card) => (
                    <div
                      key={card.id}
                      className={`clay-tile ${card.customBg ? '' : MOOD_STYLES[card.mood] || 'clay-matte-purple'} p-4 text-white min-h-[210px] flex flex-col justify-between gap-3 overflow-hidden`}
                      style={card.customBg ? { background: card.customBg } : undefined}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/22 backdrop-blur-sm truncate">
                          {card.tag}
                        </span>
                        <button
                          type="button"
                          onClick={() => setVisionCards((prev) => prev.filter((c) => c.id !== card.id))}
                          className="p-1.5 rounded-full bg-white/15 hover:bg-white/28 cursor-pointer shrink-0"
                          aria-label="Remove vision card"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {card.imageDataUrl && (
                        <div className="rounded-2xl overflow-hidden bg-black/15 max-h-36">
                          <img src={card.imageDataUrl} alt={card.title} className="w-full h-36 object-cover" />
                        </div>
                      )}
                      <div className="space-y-1.5">
                        <h3 className="text-[19px] font-semibold leading-tight">{card.title}</h3>
                        <p className="text-[12.5px] leading-relaxed opacity-92">{card.note}</p>
                      </div>
                      <div className="flex items-center justify-between text-[11px] opacity-85 pt-2 border-t border-white/20">
                        <span>Target: {card.target}</span>
                        <Sparkles className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </motion.div>
        )}

        {activeTab === 'trips' && (
          <motion.div
            key="trips"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {trips.map((trip) => {
              const daysLeft = daysUntil(trip.date);
              const fundedPct = Math.min(100, Math.round((savingsTotal / Math.max(1, trip.budget)) * 100));
              return (
                <article key={trip.id} className="grolan-card overflow-hidden">
                  <div className={`${MOOD_STYLES[trip.mood] || 'clay-matte-teal'} p-5 text-white flex items-start justify-between`}>
                    <div>
                      <div className="text-[11.5px] font-medium flex items-center gap-1.5 opacity-90">
                        <MapPin className="w-3.5 h-3.5" />
                        {formatShortDate(trip.date)}
                      </div>
                      <h3 className="text-[22px] font-semibold mt-1">{trip.destination}</h3>
                    </div>
                    <div className="text-right">
                      <DotMatrix value={daysLeft} dotSize={3.6} gap={1.8} color="#ffffff" />
                      <div className="text-[10.5px] opacity-90 mt-1">days away</div>
                    </div>
                  </div>
                  <div className="p-5 flex items-center justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <p className="text-[13px]" style={{ color: theme.textSecondary }}>
                        {trip.note}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11.5px]" style={{ color: theme.textMuted }}>
                        <span className="tabular-nums font-semibold" style={{ color: theme.textPrimary }}>
                          ${savingsTotal.toLocaleString()} / ${trip.budget.toLocaleString()} saved
                        </span>
                        <button
                          type="button"
                          onClick={() => setActivePage('money')}
                          className="underline cursor-pointer font-medium"
                          style={{ color: theme.accent }}
                        >
                          Open Savings Jar
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-2 shrink-0">
                      <DottedOrbitalRing percent={fundedPct} color="#0ea5e9" size={76} isDark={theme.isDark} />
                      <button
                        type="button"
                        onClick={() => setTrips((prev) => prev.filter((t) => t.id !== trip.id))}
                        className="text-[11px] opacity-60 hover:opacity-100 cursor-pointer flex items-center gap-1"
                        style={{ color: theme.textMuted }}
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </motion.div>
        )}

        {activeTab === 'completed' && (
          <motion.div
            key="completed"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {completedPlans.map((plan) => (
              <div key={plan.id} className="grolan-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="w-12 h-12 rounded-2xl clay-matte-yellow flex items-center justify-center shadow-md shrink-0">
                    <Trophy className="w-6 h-6 text-amber-900" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    100% Summited
                  </span>
                </div>
                <div>
                  <h3 className="text-[18px] font-semibold" style={{ color: theme.textPrimary }}>
                    {plan.title}
                  </h3>
                  <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
                    {plan.category} · Target was {formatShortDate(plan.dueDate)}
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      launchConfetti(65);
                      playChime('complete', data.settings.soundEnabled);
                    }}
                    className="px-3.5 py-1.5 rounded-full text-[12px] font-semibold text-white cursor-pointer clay-pill"
                    style={{ background: '#f59e0b' }}
                  >
                    Celebrate!
                  </button>
                  <button
                    type="button"
                    onClick={() => setGoalProgress(plan, 75)}
                    className="px-3.5 py-1.5 rounded-full text-[12px] font-medium sunny-glass-subtle cursor-pointer"
                    style={{ color: theme.textSecondary }}
                  >
                    Reopen
                  </button>
                </div>
              </div>
            ))}

            {completedPlans.length === 0 && (
              <div className="grolan-card p-10 sm:col-span-2 lg:col-span-3 text-center space-y-2">
                <Trophy className="w-10 h-10 mx-auto text-amber-400 opacity-80" />
                <p className="text-[15px] font-medium" style={{ color: theme.textPrimary }}>
                  Your trophy shelf is waiting
                </p>
                <p className="text-[12.5px]" style={{ color: theme.textMuted }}>
                  Complete any goal in Overview to celebrate it right here.
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add / Edit Goal Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="grolan-card p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[20px] font-semibold" style={{ color: theme.textPrimary }}>
                {editingPlanId ? 'Edit goal' : 'Create a goal'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 rounded-full cursor-pointer" style={{ color: theme.textMuted }}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveGoal} className="space-y-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Goal or big dream title"
                className="sunny-input w-full rounded-2xl px-4 py-2.5 text-sm outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Category"
                  className="sunny-input rounded-2xl px-3.5 py-2 text-sm outline-none"
                />
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="sunny-input rounded-2xl px-3.5 py-2 text-sm tabular-nums outline-none"
                />
              </div>
              <textarea
                rows={3}
                value={milestoneText}
                onChange={(e) => setMilestoneText(e.target.value)}
                placeholder="Milestones (one per line)"
                className="sunny-input w-full rounded-2xl px-4 py-2.5 text-sm resize-none outline-none"
              />
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Why this matters to you..."
                className="sunny-input w-full rounded-2xl px-4 py-2.5 text-sm resize-none outline-none"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-full text-sm sunny-glass-subtle cursor-pointer"
                  style={{ color: theme.textSecondary }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full text-sm font-semibold text-white cursor-pointer clay-pill"
                  style={{ background: '#18181b' }}
                >
                  Save goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Vision Modal */}
      {visionModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          onPaste={handleVisionPaste}
        >
          <div className="grolan-card p-6 max-w-md w-full space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-[20px] font-semibold" style={{ color: theme.textPrimary }}>
                Pin to Vision Board
              </h3>
              <button type="button" onClick={() => setVisionModal(false)} className="p-1.5 cursor-pointer" style={{ color: theme.textMuted }}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveVision} className="space-y-3">
              <input
                type="text"
                required
                value={vTitle}
                onChange={(e) => setVTitle(e.target.value)}
                placeholder="Dream headline"
                className="sunny-input w-full rounded-2xl px-4 py-2.5 text-sm outline-none"
              />
              <textarea
                rows={3}
                value={vNote}
                onChange={(e) => setVNote(e.target.value)}
                placeholder="Describe the feeling or snapshot..."
                className="sunny-input w-full rounded-2xl px-4 py-2.5 text-sm resize-none outline-none"
              />

              {/* Image Upload or Clipboard Paste */}
              <div
                className="rounded-2xl border border-dashed p-3 flex flex-wrap items-center justify-between gap-2"
                style={{ borderColor: theme.subtleBorder }}
              >
                <div className="text-[11.5px]" style={{ color: theme.textMuted }}>
                  Upload a photo or press <span className="font-semibold">Ctrl+V</span> to paste
                </div>
                <label className="px-3 py-1.5 rounded-full text-[11.5px] font-semibold flex items-center gap-1.5 cursor-pointer bg-violet-500/15 text-violet-700 dark:text-violet-300 shrink-0">
                  <ImagePlus className="w-3.5 h-3.5" />
                  Upload image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => compressVisionImage(e.target.files?.[0] || null, setVImage)}
                  />
                </label>
              </div>
              {vImage && (
                <div className="relative rounded-2xl overflow-hidden border max-h-40" style={{ borderColor: theme.subtleBorder }}>
                  <img src={vImage} alt="Vision preview" className="w-full max-h-40 object-cover" />
                  <button
                    type="button"
                    onClick={() => setVImage('')}
                    aria-label="Remove vision image"
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={vTag}
                  onChange={(e) => setVTag(e.target.value)}
                  placeholder="Tag (Career, Health...)"
                  className="sunny-input rounded-2xl px-3.5 py-2 text-sm outline-none"
                />
                <input
                  type="text"
                  value={vTarget}
                  onChange={(e) => setVTarget(e.target.value)}
                  placeholder="When (Spring, Q3...)"
                  className="sunny-input rounded-2xl px-3.5 py-2 text-sm outline-none"
                />
              </div>

              {visionBoards.length > 1 && (
                <div className="flex items-center gap-2">
                  <span className="text-[11.5px] shrink-0" style={{ color: theme.textMuted }}>Board</span>
                  <select
                    value={vBoardId}
                    onChange={(e) => setVBoardId(e.target.value)}
                    className="sunny-input flex-1 rounded-2xl px-3 py-1.5 text-[12.5px] outline-none"
                  >
                    {visionBoards.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Mood Swatches + Custom Color Picker */}
              <div className="flex flex-wrap items-center gap-2">
                {(['blue', 'green', 'orange', 'pink', 'purple'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setVMood(m);
                      setVCustomBg('');
                    }}
                    className={`w-8 h-8 rounded-full ${MOOD_STYLES[m]} cursor-pointer transition-transform ${
                      !vCustomBg && vMood === m ? 'ring-2 ring-offset-2 ring-zinc-900 scale-110' : 'opacity-75'
                    }`}
                    aria-label={`${m} mood`}
                  />
                ))}
                <label
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] cursor-pointer border ${
                    vCustomBg ? 'ring-2 ring-zinc-900' : ''
                  }`}
                  style={{ borderColor: theme.subtleBorder, color: theme.textSecondary }}
                  title="Pick any custom card color"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Custom</span>
                  <input
                    type="color"
                    value={vCustomBg || '#7c3aed'}
                    onChange={(e) => setVCustomBg(e.target.value)}
                    className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVisionModal(false)}
                  className="px-4 py-2 rounded-full text-sm sunny-glass-subtle cursor-pointer"
                  style={{ color: theme.textSecondary }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full text-sm font-semibold text-white cursor-pointer clay-pill"
                  style={{ background: vCustomBg || '#7c3aed' }}
                >
                  Pin dream
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Trip Modal */}
      {tripModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="grolan-card p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[20px] font-semibold" style={{ color: theme.textPrimary }}>
                Add a dream trip
              </h3>
              <button type="button" onClick={() => setTripModal(false)} className="p-1.5 cursor-pointer" style={{ color: theme.textMuted }}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveTrip} className="space-y-3">
              <input
                type="text"
                required
                value={trDest}
                onChange={(e) => setTrDest(e.target.value)}
                placeholder="Destination"
                className="sunny-input w-full rounded-2xl px-4 py-2.5 text-sm outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={trDate}
                  onChange={(e) => setTrDate(e.target.value)}
                  className="sunny-input rounded-2xl px-3.5 py-2 text-sm outline-none"
                />
                <input
                  type="number"
                  min="100"
                  value={trBudget}
                  onChange={(e) => setTrBudget(e.target.value)}
                  placeholder="Budget ($)"
                  className="sunny-input rounded-2xl px-3.5 py-2 text-sm outline-none"
                />
              </div>
              <textarea
                rows={2}
                value={trNote}
                onChange={(e) => setTrNote(e.target.value)}
                placeholder="Highlights you want to experience..."
                className="sunny-input w-full rounded-2xl px-4 py-2.5 text-sm resize-none outline-none"
              />
              <div className="flex items-center gap-2">
                {(['teal', 'blue', 'orange', 'pink'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTrMood(m)}
                    className={`w-8 h-8 rounded-full ${MOOD_STYLES[m]} cursor-pointer transition-transform ${
                      trMood === m ? 'ring-2 ring-offset-2 ring-zinc-900 scale-110' : 'opacity-75'
                    }`}
                    aria-label={`${m} trip theme`}
                  />
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTripModal(false)}
                  className="px-4 py-2 rounded-full text-sm sunny-glass-subtle cursor-pointer"
                  style={{ color: theme.textSecondary }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full text-sm font-semibold text-white cursor-pointer clay-pill"
                  style={{ background: '#0e7490' }}
                >
                  Save trip
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
