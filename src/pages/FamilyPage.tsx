import { FormEvent, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Cake,
  CalendarDays,
  Check,
  Home,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { DotMatrix } from '../components/ui/DotMatrix';
import { useAvatar } from '../context/AvatarContext';
import { usePlanner } from '../context/PlannerContext';
import { launchConfetti } from '../lib/confetti';
import { formatShortDate } from '../lib/dates';
import { SkyThemeConfig } from '../lib/skyTheme';

interface FamilyPageProps {
  theme: SkyThemeConfig;
}

type FamilyTab = 'overview' | 'chores' | 'groceries' | 'meals' | 'events';

interface MealEntry {
  day: string;
  meal: string;
}

interface BirthdayEntry {
  id: string;
  name: string;
  date: string;
}

const MEMBER_COLORS = ['#3b82b6', '#cf6f4d', '#4d9c75', '#8c69ab', '#c28b2c'];
const DAYS_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MEALS_KEY = 'grolan_family_meals_v1';
const BIRTHDAYS_KEY = 'grolan_family_birthdays_v1';

const DEFAULT_MEALS: MealEntry[] = [
  { day: 'Mon', meal: 'Lemon herb pasta & salad' },
  { day: 'Tue', meal: 'Veggie taco bowls' },
  { day: 'Wed', meal: 'Miso ramen & soft eggs' },
  { day: 'Thu', meal: 'Sheet-pan roasted salmon' },
  { day: 'Fri', meal: 'Homemade pizza night' },
  { day: 'Sat', meal: 'Brunch pancakes & berries' },
  { day: 'Sun', meal: 'Slow-cooked cozy soup' },
];

const DEFAULT_BIRTHDAYS: BirthdayEntry[] = [
  { id: 'b1', name: 'Ana', date: 'Dec 29' },
  { id: 'b2', name: 'Mom', date: 'Feb 14' },
];

export function FamilyPage({ theme }: FamilyPageProps) {
  const {
    data,
    todayKey,
    addFamilyMember,
    deleteFamilyMember,
    addFamilyTask,
    toggleFamilyTask,
    deleteFamilyTask,
    clearCompletedShopping,
    showToast,
  } = usePlanner();
  const { triggerReaction } = useAvatar();

  const [tab, setTab] = useState<FamilyTab>('overview');
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState('Member');
  const [choreTitle, setChoreTitle] = useState('');
  const [choreAssignee, setChoreAssignee] = useState(data.familyMembers[0]?.id || '');
  const [shopTitle, setShopTitle] = useState('');
  const [wheelAngle, setWheelAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winnerName, setWinnerName] = useState<string | null>(null);

  const [meals, setMeals] = useState<MealEntry[]>(() => {
    try {
      const saved = localStorage.getItem(MEALS_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_MEALS;
    } catch {
      return DEFAULT_MEALS;
    }
  });

  const [birthdays, setBirthdays] = useState<BirthdayEntry[]>(() => {
    try {
      const saved = localStorage.getItem(BIRTHDAYS_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_BIRTHDAYS;
    } catch {
      return DEFAULT_BIRTHDAYS;
    }
  });

  const [bdayName, setBdayName] = useState('');
  const [bdayDate, setBdayDate] = useState('');

  useEffect(() => {
    try { localStorage.setItem(MEALS_KEY, JSON.stringify(meals)); } catch { /* ignore */ }
  }, [meals]);

  useEffect(() => {
    try { localStorage.setItem(BIRTHDAYS_KEY, JSON.stringify(birthdays)); } catch { /* ignore */ }
  }, [birthdays]);

  const chores = data.familyTasks.filter((f) => f.kind === 'chore');
  const choresDone = chores.filter((c) => c.completed).length;
  const shopping = data.familyTasks.filter((f) => f.kind === 'shopping');
  const familyEvents = data.events.filter((e) => e.category === 'family');

  const getMemberName = (id: string) => data.familyMembers.find((m) => m.id === id)?.name || 'Unassigned';
  const getMemberColor = (id: string) => data.familyMembers.find((m) => m.id === id)?.color || theme.accent;

  const handleAddMember = (e: FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) return;
    addFamilyMember({
      name: memberName.trim(),
      role: memberRole.trim() || 'Member',
      color: MEMBER_COLORS[data.familyMembers.length % MEMBER_COLORS.length],
    });
    setMemberName('');
    triggerReaction('wave', `Welcome home, ${memberName.trim()}!`);
  };

  const handleAddChore = (e: FormEvent) => {
    e.preventDefault();
    if (!choreTitle.trim()) return;
    addFamilyTask({
      title: choreTitle.trim(),
      kind: 'chore',
      assigneeId: choreAssignee || data.familyMembers[0]?.id || '',
      completed: false,
      dueDate: todayKey,
    });
    setChoreTitle('');
    triggerReaction('cheer', 'Chore added to the board!');
  };

  const handleAddShop = (e: FormEvent) => {
    e.preventDefault();
    if (!shopTitle.trim()) return;
    addFamilyTask({
      title: shopTitle.trim(),
      kind: 'shopping',
      assigneeId: '',
      completed: false,
      dueDate: todayKey,
    });
    setShopTitle('');
  };

  const handleSpinWheel = () => {
    if (spinning || data.familyMembers.length === 0) return;
    setSpinning(true);
    setWinnerName(null);
    const members = data.familyMembers;
    const pickedIdx = Math.floor(Math.random() * members.length);
    const slice = 360 / members.length;
    const extraSpins = 4 * 360;
    const targetMod = (360 - (pickedIdx * slice + slice / 2)) % 360;
    const nextAngle = wheelAngle - (wheelAngle % 360) + extraSpins + targetMod;
    setWheelAngle(nextAngle);
    window.setTimeout(() => {
      setSpinning(false);
      const winner = members[pickedIdx];
      setWinnerName(winner.name);
      setChoreAssignee(winner.id);
      launchConfetti(28);
      triggerReaction('celebrate', `Wheel picked ${winner.name}!`);
      showToast(`Chore wheel picked ${winner.name}!`);
    }, 2400);
  };

  const handleAddBirthday = (e: FormEvent) => {
    e.preventDefault();
    if (!bdayName.trim() || !bdayDate.trim()) return;
    setBirthdays((prev) => [...prev, { id: `bd-${Date.now()}`, name: bdayName.trim(), date: bdayDate.trim() }]);
    setBdayName('');
    setBdayDate('');
    triggerReaction('celebrate', `Birthday saved!`);
  };

  const tabs: { id: FamilyTab; label: string; icon: typeof Home }[] = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'chores', label: 'Chores', icon: Check },
    { id: 'groceries', label: 'Groceries', icon: ShoppingBag },
    { id: 'meals', label: 'Meal Plan', icon: UtensilsCrossed },
    { id: 'events', label: 'Events & Birthdays', icon: Cake },
  ];

  return (
    <div className="space-y-6">
      {/* Header matching Goals aesthetic */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[36px] sm:text-[42px] font-medium tracking-tight leading-none" style={{ color: theme.textPrimary }}>
            Family &amp; Home
          </h1>
          <p className="text-[14px] mt-1.5" style={{ color: theme.textMuted }}>
            Shared chores, groceries, weekly dinners, and favorite dates together.
          </p>
        </div>

        {/* Tab Bar */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-full sunny-glass-subtle">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className="px-3.5 py-1.5 rounded-full text-[12px] font-medium flex items-center gap-1.5 cursor-pointer transition-all whitespace-nowrap"
                style={
                  active
                    ? { background: theme.isDark ? '#ffe029' : '#18181b', color: theme.isDark ? '#18181b' : '#ffffff' }
                    : { color: theme.textSecondary }
                }
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Matte Clay Hero Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="clay-tile clay-matte-blue p-4 text-white min-h-[132px] flex flex-col justify-between">
          <span className="text-[13px] font-medium opacity-90 flex items-center gap-1.5">
            <Users className="w-4 h-4" /> Household
          </span>
          <DotMatrix value={data.familyMembers.length} dotSize={3.8} gap={1.9} color="#ffffff" />
        </div>
        <div className="clay-tile clay-matte-green p-4 text-white min-h-[132px] flex flex-col justify-between">
          <span className="text-[13px] font-medium opacity-90 flex items-center gap-1.5">
            <Check className="w-4 h-4" /> Chores Done
          </span>
          <div className="flex items-baseline gap-2">
            <DotMatrix value={`${choresDone}/${chores.length}`} dotSize={3.2} gap={1.6} color="#ffffff" />
          </div>
        </div>
        <div className="clay-tile clay-matte-orange p-4 text-white min-h-[132px] flex flex-col justify-between">
          <span className="text-[13px] font-medium opacity-90 flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4" /> Groceries
          </span>
          <DotMatrix value={shopping.filter((s) => !s.completed).length} dotSize={3.8} gap={1.9} color="#ffffff" />
        </div>
        <div className="clay-tile clay-matte-purple p-4 text-white min-h-[132px] flex flex-col justify-between">
          <span className="text-[13px] font-medium opacity-90 flex items-center gap-1.5">
            <Cake className="w-4 h-4" /> Celebrations
          </span>
          <DotMatrix value={birthdays.length + familyEvents.length} dotSize={3.8} gap={1.9} color="#ffffff" />
        </div>
      </div>

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Household Crew */}
          <section className="lg:col-span-7 grolan-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[19px] font-medium" style={{ color: theme.textPrimary }}>Household Crew</h2>
              <form onSubmit={handleAddMember} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Name"
                  className="sunny-input rounded-full px-3.5 py-1.5 text-xs w-28"
                />
                <input
                  type="text"
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value)}
                  placeholder="Role"
                  className="sunny-input rounded-full px-3.5 py-1.5 text-xs w-24"
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#18181b] text-white cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </form>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {data.familyMembers.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl p-3.5 flex items-center gap-3 group"
                  style={{ background: theme.subtleBg }}
                >
                  <span
                    className="w-10 h-10 rounded-2xl text-white font-semibold flex items-center justify-center shrink-0 shadow-md"
                    style={{ background: m.color }}
                  >
                    {m.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-medium truncate" style={{ color: theme.textPrimary }}>{m.name}</p>
                    <p className="text-[11px] truncate" style={{ color: theme.textMuted }}>{m.role}</p>
                  </div>
                  {data.familyMembers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteFamilyMember(m.id)}
                      className="opacity-0 group-hover:opacity-100 text-rose-500 p-1 cursor-pointer"
                      title="Remove member"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Chore Spinner Wheel */}
          <section className="lg:col-span-5 grolan-card p-6 flex flex-col items-center justify-between gap-4">
            <div className="text-center">
              <h2 className="text-[19px] font-medium flex items-center justify-center gap-1.5" style={{ color: theme.textPrimary }}>
                <Sparkles className="w-4 h-4 text-amber-500" />
                Chore Wheel
              </h2>
              <p className="text-[12px]" style={{ color: theme.textMuted }}>Spin fairly to pick who goes next</p>
            </div>

            <div className="relative flex items-center justify-center">
              <span className="absolute -top-2 z-10 w-0 h-0 border-l-[8px] border-r-[8px] border-t-[14px] border-l-transparent border-r-transparent border-t-[#18181b]" />
              <motion.svg
                viewBox="0 0 180 180"
                className="w-44 h-44 drop-shadow-lg"
                animate={{ rotate: wheelAngle }}
                transition={{ duration: 2.4, ease: [0.16, 1, 0.3, 1] }}
              >
                {data.familyMembers.map((m, idx) => {
                  const total = Math.max(1, data.familyMembers.length);
                  const a0 = ((idx / total) * 360 - 90) * (Math.PI / 180);
                  const a1 = (((idx + 1) / total) * 360 - 90) * (Math.PI / 180);
                  const x0 = 90 + Math.cos(a0) * 82;
                  const y0 = 90 + Math.sin(a0) * 82;
                  const x1 = 90 + Math.cos(a1) * 82;
                  const y1 = 90 + Math.sin(a1) * 82;
                  const mid = (a0 + a1) / 2;
                  return (
                    <g key={m.id}>
                      <path
                        d={
                          total === 1
                            ? 'M 90 8 A 82 82 0 1 1 89.9 8 Z'
                            : `M 90 90 L ${x0} ${y0} A 82 82 0 ${total < 2 ? 1 : 0} 1 ${x1} ${y1} Z`
                        }
                        fill={m.color}
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                      <text
                        x={90 + Math.cos(mid) * 48}
                        y={90 + Math.sin(mid) * 48}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#ffffff"
                        fontSize="12"
                        fontWeight="600"
                      >
                        {m.name.slice(0, 7)}
                      </text>
                    </g>
                  );
                })}
                <circle cx="90" cy="90" r="14" fill="#ffffff" />
              </motion.svg>
            </div>

            <div className="flex flex-col items-center gap-2">
              {winnerName && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                  Winner: {winnerName}
                </span>
              )}
              <button
                type="button"
                onClick={handleSpinWheel}
                disabled={spinning}
                className="px-6 py-2 rounded-full text-xs font-semibold bg-[#18181b] text-white cursor-pointer clay-pill disabled:opacity-50"
              >
                {spinning ? 'Spinning...' : 'Spin Wheel'}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB: CHORES */}
      {tab === 'chores' && (
        <section className="grolan-card p-6 space-y-4">
          <form onSubmit={handleAddChore} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={choreTitle}
              onChange={(e) => setChoreTitle(e.target.value)}
              placeholder="Add a household chore..."
              className="sunny-input flex-1 min-w-[200px] rounded-full px-4 py-2.5 text-sm"
            />
            <select
              value={choreAssignee}
              onChange={(e) => setChoreAssignee(e.target.value)}
              className="sunny-input rounded-full px-4 py-2.5 text-sm"
            >
              {data.familyMembers.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
            <button type="submit" className="px-5 py-2.5 rounded-full text-sm font-medium bg-[#18181b] text-white cursor-pointer">
              Add Chore
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {chores.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl p-3.5 flex items-center gap-3"
                style={{ background: theme.subtleBg }}
              >
                <button
                  type="button"
                  onClick={() => {
                    toggleFamilyTask(c.id);
                    if (!c.completed) triggerReaction('cheer', 'Nice teamwork!');
                  }}
                  className="w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 cursor-pointer"
                  style={{
                    borderColor: c.completed ? '#16a34a' : theme.subtleBorder,
                    background: c.completed ? '#16a34a' : 'transparent',
                    color: '#ffffff',
                  }}
                >
                  {c.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm truncate ${c.completed ? 'line-through opacity-50' : ''}`} style={{ color: theme.textPrimary }}>
                    {c.title}
                  </p>
                  <span
                    className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10.5px] font-medium text-white"
                    style={{ background: getMemberColor(c.assigneeId) }}
                  >
                    {getMemberName(c.assigneeId)}
                  </span>
                </div>
                <button type="button" onClick={() => deleteFamilyTask(c.id)} className="text-rose-500 p-1 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB: GROCERIES */}
      {tab === 'groceries' && (
        <section className="grolan-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[19px] font-medium" style={{ color: theme.textPrimary }}>Shared Grocery List</h2>
            <button
              type="button"
              onClick={clearCompletedShopping}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer"
              style={{ background: theme.subtleBg, color: theme.textSecondary }}
            >
              Clear checked
            </button>
          </div>
          <form onSubmit={handleAddShop} className="flex gap-2">
            <input
              type="text"
              value={shopTitle}
              onChange={(e) => setShopTitle(e.target.value)}
              placeholder="Add item (e.g. Oat milk, avocados)..."
              className="sunny-input flex-1 rounded-full px-4 py-2.5 text-sm"
            />
            <button type="submit" className="px-5 py-2.5 rounded-full text-sm font-medium bg-[#18181b] text-white cursor-pointer">
              Add
            </button>
          </form>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {shopping.map((item) => (
              <div key={item.id} className="rounded-2xl p-3 flex items-center gap-2.5" style={{ background: theme.subtleBg }}>
                <button
                  type="button"
                  onClick={() => toggleFamilyTask(item.id)}
                  className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 cursor-pointer"
                  style={{
                    borderColor: item.completed ? '#16a34a' : theme.subtleBorder,
                    background: item.completed ? '#16a34a' : 'transparent',
                    color: '#ffffff',
                  }}
                >
                  {item.completed && <Check className="w-3 h-3 stroke-[3]" />}
                </button>
                <span className={`flex-1 text-sm truncate ${item.completed ? 'line-through opacity-50' : ''}`} style={{ color: theme.textPrimary }}>
                  {item.title}
                </span>
                <button type="button" onClick={() => deleteFamilyTask(item.id)} className="text-rose-500 p-1 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB: MEAL PLAN */}
      {tab === 'meals' && (
        <section className="grolan-card p-6 space-y-4">
          <h2 className="text-[19px] font-medium flex items-center gap-2" style={{ color: theme.textPrimary }}>
            <UtensilsCrossed className="w-5 h-5 text-orange-500" />
            Weekly Dinner &amp; Meal Plan
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {DAYS_ORDER.map((day) => {
              const entry = meals.find((m) => m.day === day) || { day, meal: '' };
              return (
                <div key={day} className="rounded-2xl p-4 space-y-2" style={{ background: theme.subtleBg }}>
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                    {day}
                  </span>
                  <input
                    type="text"
                    value={entry.meal}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMeals((prev) =>
                        prev.some((m) => m.day === day)
                          ? prev.map((m) => (m.day === day ? { ...m, meal: val } : m))
                          : [...prev, { day, meal: val }]
                      );
                    }}
                    placeholder="Plan meal..."
                    className="w-full bg-transparent text-[13.5px] font-medium focus:outline-none"
                    style={{ color: theme.textPrimary }}
                  />
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB: EVENTS & BIRTHDAYS */}
      {tab === 'events' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="grolan-card p-6 space-y-4">
            <h2 className="text-[19px] font-medium flex items-center gap-2" style={{ color: theme.textPrimary }}>
              <CalendarDays className="w-5 h-5 text-indigo-500" />
              Family Calendar Events
            </h2>
            {familyEvents.length === 0 ? (
              <p className="text-sm py-8 text-center" style={{ color: theme.textMuted }}>
                No family events on the calendar yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {familyEvents.map((ev) => (
                  <div key={ev.id} className="rounded-2xl p-3.5 flex items-center justify-between gap-2" style={{ background: theme.subtleBg }}>
                    <div>
                      <p className="text-sm font-medium" style={{ color: theme.textPrimary }}>{ev.title}</p>
                      <p className="text-xs" style={{ color: theme.textMuted }}>{formatShortDate(ev.date)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="grolan-card p-6 space-y-4">
            <h2 className="text-[19px] font-medium flex items-center gap-2" style={{ color: theme.textPrimary }}>
              <Cake className="w-5 h-5 text-pink-500" />
              Birthdays &amp; Anniversaries
            </h2>
            <form onSubmit={handleAddBirthday} className="flex flex-wrap gap-2">
              <input
                type="text"
                value={bdayName}
                onChange={(e) => setBdayName(e.target.value)}
                placeholder="Name"
                className="sunny-input flex-1 rounded-full px-3.5 py-2 text-xs"
              />
              <input
                type="text"
                value={bdayDate}
                onChange={(e) => setBdayDate(e.target.value)}
                placeholder="Date (e.g. Mar 12)"
                className="sunny-input w-32 rounded-full px-3.5 py-2 text-xs"
              />
              <button type="submit" className="px-4 py-2 rounded-full text-xs font-medium bg-pink-600 text-white cursor-pointer">
                Add
              </button>
            </form>
            <div className="space-y-2">
              {birthdays.map((b) => (
                <div key={b.id} className="rounded-2xl p-3 flex items-center justify-between" style={{ background: theme.subtleBg }}>
                  <div className="flex items-center gap-2.5">
                    <Cake className="w-4 h-4 text-pink-500" />
                    <span className="text-sm font-medium" style={{ color: theme.textPrimary }}>{b.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-pink-100 text-pink-700">{b.date}</span>
                    <button
                      type="button"
                      onClick={() => setBirthdays((prev) => prev.filter((x) => x.id !== b.id))}
                      className="text-rose-500 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
