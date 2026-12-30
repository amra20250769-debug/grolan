import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  Check,
  Flame,
  Pencil,
  PieChart,
  PiggyBank,
  Plus,
  Receipt,
  Repeat,
  Sparkles,
  Trash2,
  TrendingDown,
  Wallet,
  X,
} from 'lucide-react';
import {
  CoinFaceBadge,
  CoinHatBuddy,
  FlameBillBuddy,
} from '../components/illustrations/DashboardMascots';
import { InteractiveBuddy } from '../components/illustrations/InteractiveBuddy';
import { DotMatrix } from '../components/ui/DotMatrix';
import { useAvatar } from '../context/AvatarContext';
import { usePlanner } from '../context/PlannerContext';
import { addDays } from '../lib/dates';
import { playChime } from '../lib/sound';
import { SkyThemeConfig } from '../lib/skyTheme';

interface MoneyPageProps {
  theme: SkyThemeConfig;
}

interface SpendCat {
  key: string;
  label: string;
  color: string;
  soft: string;
  letter: string;
}

const SPEND_CATS: SpendCat[] = [
  { key: 'Food', label: 'Food', color: '#ef4444', soft: '#fee2e2', letter: 'F' },
  { key: 'Transport', label: 'Transport', color: '#2563eb', soft: '#dbeafe', letter: 'T' },
  { key: 'Fun', label: 'Fun', color: '#8b5cf6', soft: '#ede9fe', letter: 'U' },
  { key: 'Home', label: 'Home', color: '#f59e0b', soft: '#fef3c7', letter: 'H' },
  { key: 'Health', label: 'Health', color: '#16a34a', soft: '#dcfce7', letter: 'H' },
  { key: 'Shopping', label: 'Shopping', color: '#ec4899', soft: '#fce7f3', letter: 'S' },
];

interface BillDef {
  id: string;
  name: string;
  amount: number;
  inDays: number;
  badge: string;
  badgeBg: string;
  badgeText: string;
  recurring: boolean;
}

const DEFAULT_BILLS: BillDef[] = [];

interface IncomeEntry {
  id: string;
  name: string;
  amount: number;
  currency: string;
  source: string;
  frequency: 'monthly' | 'weekly' | 'biweekly' | 'once';
  date: string;
}

interface BudgetAllocation {
  id: string;
  category: string;
  amount: number;
  color: string;
}

interface JarState {
  id: string;
  title: string;
  subtitle: string;
  target: number;
  saved: number;
  monthly: number;
  color: string;
  soft: string;
  lidColor: string;
  planLink?: boolean;
}

const INITIAL_JARS: JarState[] = [];
const BILLS_KEY = 'grolan-money-bills-v1';
const INCOMES_KEY = 'grolan-money-incomes-v1';
const ALLOC_KEY = 'grolan-money-allocations-v1';
const FX_KEY = 'grolan-money-fx-v1';

interface FixedCurrencySettings {
  displayCurrency: string;
}

const DEFAULT_FX: FixedCurrencySettings = { displayCurrency: 'USD' };

const CURRENCY_OPTIONS = [
  { code: 'USD', label: 'USD ($)' },
  { code: 'LKR', label: 'LKR (Rs)' },
  { code: 'EUR', label: 'EUR (€)' },
  { code: 'GBP', label: 'GBP (£)' },
  { code: 'INR', label: 'INR (₹)' },
];

function currencyPrefix(cur: string): string {
  switch (cur) {
    case 'LKR': return 'Rs ';
    case 'EUR': return '€';
    case 'GBP': return '£';
    case 'INR': return '₹';
    default: return '$';
  }
}

function getJarSteps(cur: string) {
  switch (cur) {
    case 'LKR':
      return { tap: 100, mid: 500, big: 1000, defaultTarget: 50000, defaultMonthly: 5000, coinLabel: '100' };
    case 'INR':
      return { tap: 50, mid: 250, big: 500, defaultTarget: 25000, defaultMonthly: 2500, coinLabel: '50' };
    default:
      return { tap: 1, mid: 10, big: 50, defaultTarget: 1000, defaultMonthly: 100, coinLabel: '1' };
  }
}

function formatFixedAmount(amount: number, cur: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const isWhole = cur === 'LKR' || cur === 'INR' || Math.abs(safe - Math.round(safe)) < 0.005;
  const formatted = isWhole
    ? Math.round(safe).toLocaleString()
    : (Math.round(safe * 100) / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${currencyPrefix(cur)}${formatted}`;
}

function formatShortTick(amount: number, cur: string): string {
  const prefix = currencyPrefix(cur);
  if (amount >= 1_000_000) return `${prefix}${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1000) return `${prefix}${(amount / 1000).toFixed(amount >= 10_000 ? 0 : 1)}k`;
  return `${prefix}${Math.round(amount)}`;
}
const ALLOC_COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#ef4444', '#06b6d4'];

export function MoneyPage({ theme }: MoneyPageProps) {
  const {
    data,
    todayKey,
    addTransaction,
    deleteTransaction,
    addSavingsEntry,
    setActivePage,
    showToast,
  } = usePlanner();
  const { triggerReaction } = useAvatar();

  const [amountInput, setAmountInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [selectedCat, setSelectedCat] = useState<string>('Food');
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);

  const [paidBills, setPaidBills] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem('grolan-paid-bills');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const JAR_THEMES = [
    { color: '#2ea8f5', soft: '#e8f5ff', lidColor: '#258cf0', label: 'Sky' },
    { color: '#8b5cf6', soft: '#f2ecff', lidColor: '#7c3aed', label: 'Violet' },
    { color: '#10b981', soft: '#e6f9f0', lidColor: '#0f9a6d', label: 'Mint' },
    { color: '#f59e0b', soft: '#fef7e0', lidColor: '#d97706', label: 'Gold' },
    { color: '#ec4899', soft: '#fce7f3', lidColor: '#db2777', label: 'Rose' },
  ];

  const [coinBursts, setCoinBursts] = useState<Record<string, number>>({});
  const [editingJar, setEditingJar] = useState<JarState | null>(null);
  const [jarModalOpen, setJarModalOpen] = useState(false);
  const [jarTitle, setJarTitle] = useState('');
  const [jarSubtitle, setJarSubtitle] = useState('');
  const [jarTarget, setJarTarget] = useState('1000');
  const [jarSaved, setJarSaved] = useState('0');
  const [jarMonthly, setJarMonthly] = useState('100');
  const [jarThemeIdx, setJarThemeIdx] = useState(0);

  const [jars, setJars] = useState<JarState[]>(() => {
    try {
      const raw = localStorage.getItem('grolan-jars-v1');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return INITIAL_JARS;
  });

  useEffect(() => {
    try {
      localStorage.setItem('grolan-paid-bills', JSON.stringify(paidBills));
    } catch {
      // ignore
    }
  }, [paidBills]);

  useEffect(() => {
    try {
      localStorage.setItem('grolan-jars-v1', JSON.stringify(jars));
    } catch {
      // ignore
    }
  }, [jars]);

  // Editable Bills & Subscriptions state (clean slate)
  const [bills, setBills] = useState<(BillDef & { archived?: boolean })[]>(() => {
    try {
      const raw = localStorage.getItem(BILLS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return DEFAULT_BILLS;
  });
  const [showBillForm, setShowBillForm] = useState(false);
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billInDays, setBillInDays] = useState('7');
  const [billRecurring, setBillRecurring] = useState(true);

  useEffect(() => {
    try { localStorage.setItem(BILLS_KEY, JSON.stringify(bills)); } catch { /* ignore */ }
  }, [bills]);

  // Income Setup state (clean slate)
  const [incomes, setIncomes] = useState<IncomeEntry[]>(() => {
    try {
      const raw = localStorage.getItem(INCOMES_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [];
  });
  const [showIncomeForm, setShowIncomeForm] = useState(false);
  const [incName, setIncName] = useState('');
  const [incAmount, setIncAmount] = useState('');
  const [incCurrency, setIncCurrency] = useState('USD');
  const [incSource, setIncSource] = useState('Salary');
  const [incFreq, setIncFreq] = useState<IncomeEntry['frequency']>('monthly');

  useEffect(() => {
    try { localStorage.setItem(INCOMES_KEY, JSON.stringify(incomes)); } catch { /* ignore */ }
  }, [incomes]);

  // Budget Allocation state (unlimited custom categories, clean slate)
  const [allocations, setAllocations] = useState<BudgetAllocation[]>(() => {
    try {
      const raw = localStorage.getItem(ALLOC_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [];
  });
  const [showAllocForm, setShowAllocForm] = useState(false);
  const [allocCat, setAllocCat] = useState('');
  const [allocAmt, setAllocAmt] = useState('');

  const [fx, setFx] = useState<FixedCurrencySettings>(() => {
    try {
      const raw = localStorage.getItem(FX_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.displayCurrency) return { displayCurrency: String(parsed.displayCurrency) };
      }
      // If user already logged an LKR income before setting a fixed currency, default cleanly to LKR
      const incRaw = localStorage.getItem(INCOMES_KEY);
      if (incRaw) {
        const parsedInc = JSON.parse(incRaw);
        if (Array.isArray(parsedInc) && parsedInc.some((i) => i?.currency === 'LKR')) {
          return { displayCurrency: 'LKR' };
        }
      }
    } catch { /* ignore */ }
    return DEFAULT_FX;
  });

  useEffect(() => {
    try { localStorage.setItem(FX_KEY, JSON.stringify(fx)); } catch { /* ignore */ }
  }, [fx]);

  const activeCur = fx.displayCurrency || 'USD';
  const curPrefix = currencyPrefix(activeCur);
  const jarSteps = getJarSteps(activeCur);
  const fmtMoney = (amt: number) => formatFixedAmount(amt, activeCur);

  // Keep the add-income currency dropdown synced with the fixed currency
  useEffect(() => {
    setIncCurrency(activeCur);
  }, [activeCur]);

  const changeFixedCurrency = (nextCur: string) => {
    setFx({ displayCurrency: nextCur });
    setIncCurrency(nextCur);
    showToast(`All Money tabs set to ${nextCur} (${currencyPrefix(nextCur).trim()})`);
  };

  useEffect(() => {
    try { localStorage.setItem(ALLOC_KEY, JSON.stringify(allocations)); } catch { /* ignore */ }
  }, [allocations]);

  // All incomes summed directly in the single fixed currency (no mixed conversions)
  const totalMonthlyIncome = useMemo(() => {
    return incomes.reduce((sum, inc) => {
      const monthly =
        inc.frequency === 'weekly' ? inc.amount * 4.33
        : inc.frequency === 'biweekly' ? inc.amount * 2.165
        : inc.amount;
      return sum + monthly;
    }, 0);
  }, [incomes]);

  const totalAllocated = useMemo(
    () => allocations.reduce((sum, a) => sum + a.amount, 0),
    [allocations]
  );
  const overAllocated = totalMonthlyIncome > 0 && totalAllocated > totalMonthlyIncome;

  const budget = Math.max(
    0,
    totalAllocated > 0
      ? Math.round(totalAllocated)
      : Math.round(totalMonthlyIncome) > 0
        ? Math.round(totalMonthlyIncome)
        : Math.round(data.settings.monthlyBudget || 0)
  );
  const dailyBudget = budget > 0 ? Math.round(budget / 30) : 0;

  const [year, month, dayNum] = todayKey.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const daysLeft = Math.max(1, daysInMonth - dayNum + 1);
  const monthName = new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'long' });

  // Category spend breakdown (strictly from real user transactions)
  const categoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    SPEND_CATS.forEach((c) => { totals[c.key] = 0; });
    const monthPrefix = todayKey.slice(0, 7);
    const expenses = data.transactions.filter(
      (tx) => tx.type === 'expense' && tx.date.startsWith(monthPrefix)
    );
    expenses.forEach((tx) => {
      const matched =
        SPEND_CATS.find((c) => tx.category.toLowerCase().includes(c.key.toLowerCase()))?.key ||
        'Home';
      totals[matched] = (totals[matched] || 0) + tx.amount;
    });
    return totals;
  }, [data.transactions, todayKey]);

  const monthSpent = useMemo(
    () => Object.values(categoryTotals).reduce((a, b) => a + b, 0),
    [categoryTotals]
  );
  const monthLeft = Math.max(0, Math.round(budget - monthSpent));
  const perDayRemaining = Math.round(monthLeft / daysLeft);
  const budgetUsedPct = budget > 0 ? Math.min(100, Math.round((monthSpent / budget) * 100)) : 0;

  const sortedCats = useMemo(() => {
    return Object.entries(categoryTotals)
      .map(([key, amount]) => {
        const meta = SPEND_CATS.find((c) => c.key === key) || SPEND_CATS[0];
        return { ...meta, amount };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [categoryTotals]);

  const biggestCat = sortedCats[0];
  const biggestPct = monthSpent > 0 ? Math.round((biggestCat.amount / monthSpent) * 100) : 0;

  // Today's receipts (strictly real transactions for today)
  const todayExpenses = useMemo(
    () => data.transactions.filter((tx) => tx.type === 'expense' && tx.date === todayKey),
    [data.transactions, todayKey]
  );

  const spentToday = todayExpenses.reduce((s, tx) => s + tx.amount, 0);
  const leftToday = Math.max(0, Math.round(dailyBudget - spentToday));
  const todayPct = dailyBudget > 0 ? Math.min(100, Math.round((spentToday / dailyBudget) * 100)) : 0;

  // Savings jars total %
  const totalSaved = jars.reduce((s, j) => s + j.saved, 0);
  const totalTarget = jars.reduce((s, j) => s + j.target, 0);
  const savedPct = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

  // Active bills & next unpaid bill
  const activeBills = useMemo(() => bills.filter((b) => !b.archived), [bills]);
  const nextBill = activeBills.find((b) => !paidBills[b.id]) || activeBills[0] || null;
  const totalBillsMonthly = activeBills.reduce((s, b) => s + b.amount, 0);
  const totalSubsMonthly = activeBills.filter((b) => b.recurring).reduce((s, b) => s + b.amount, 0);

  // Horizontal 18-day bills strip
  const billDaysStrip = useMemo(() => {
    return Array.from({ length: 18 }, (_, i) => {
      const dk = addDays(todayKey, i);
      const dt = new Date(Number(dk.slice(0, 4)), Number(dk.slice(5, 7)) - 1, Number(dk.slice(8, 10)));
      const wk = dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
      const day = dt.getDate();
      const isNewMonth = day === 1;
      const monthTag = isNewMonth ? dt.toLocaleDateString('en-US', { month: 'short' }).toUpperCase() : '';
      const dueBill = activeBills.find((b) => b.inDays === i);
      return { dk, wk, day, monthTag, dueBill, isToday: i === 0 };
    });
  }, [todayKey, activeBills]);

  // Donut arcs
  const donutSegments = useMemo(() => {
    const r = 64;
    const circ = 2 * Math.PI * r;
    let offset = 0;
    return sortedCats.map((cat) => {
      const ratio = monthSpent > 0 ? cat.amount / monthSpent : 0;
      const len = ratio * circ;
      const seg = { ...cat, dashArray: `${len} ${circ}`, dashOffset: -offset };
      offset += len;
      return seg;
    });
  }, [sortedCats, monthSpent]);

  // 6 months spending curve (real transactions per month)
  const sixMonths = useMemo(() => {
    const vals = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(year, month - 1 - (5 - i), 1);
      const pref = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return Math.round(
        data.transactions
          .filter((tx) => tx.type === 'expense' && tx.date.startsWith(pref))
          .reduce((s, tx) => s + tx.amount, 0)
      );
    });
    const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    const diffPct = budget > 0 ? Math.round(((budget - vals[5]) / budget) * 100) : 0;
    return { vals, avg, diffPct };
  }, [data.transactions, year, month, budget]);

  const handleAddBill = (e: FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(billAmount);
    if (!billName.trim() || !amt || amt <= 0) return;
    const days = Math.max(0, Math.min(365, parseInt(billInDays, 10) || 0));
    const palette = [
      { bg: '#e4e8fb', text: '#3f51b5' },
      { bg: '#ffe2e2', text: '#c53030' },
      { bg: '#efe4fc', text: '#7e22ce' },
      { bg: '#dcfce7', text: '#15803d' },
      { bg: '#fef3c7', text: '#b45309' },
    ];
    const p = palette[bills.length % palette.length];
    setBills((prev) => [
      ...prev,
      {
        id: `bill-${Date.now()}`,
        name: billName.trim(),
        amount: amt,
        inDays: days,
        badge: billName.trim().slice(0, 1).toUpperCase(),
        badgeBg: p.bg,
        badgeText: p.text,
        recurring: billRecurring,
      },
    ]);
    setBillName('');
    setBillAmount('');
    setShowBillForm(false);
    showToast(`Added bill "${billName.trim()}"`);
  };

  const handleDeleteBill = (id: string) => {
    setBills((prev) => prev.filter((b) => b.id !== id));
    showToast('Bill removed');
  };

  const handleToggleArchiveBill = (id: string) => {
    setBills((prev) => prev.map((b) => (b.id === id ? { ...b, archived: !b.archived } : b)));
  };

  const handleAddIncome = (e: FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(incAmount);
    if (!incName.trim() || !amt || amt <= 0) return;
    const chosenCur = incCurrency || activeCur;
    setIncomes((prev) => [
      ...prev,
      {
        id: `inc-${Date.now()}`,
        name: incName.trim(),
        amount: amt,
        currency: chosenCur,
        source: incSource.trim() || 'Other',
        frequency: incFreq,
        date: todayKey,
      },
    ]);
    if (chosenCur !== activeCur) {
      setFx({ displayCurrency: chosenCur });
      setIncomes((prev) => prev.map((x) => ({ ...x, currency: chosenCur })));
      setIncName('');
      setIncAmount('');
      setShowIncomeForm(false);
      showToast(`Added "${incName.trim()}" — switched all totals to ${chosenCur}`);
      return;
    }
    setIncName('');
    setIncAmount('');
    setShowIncomeForm(false);
    showToast(`Added income "${incName.trim()}" (${formatFixedAmount(amt, activeCur)})`);
  };

  const handleApply503020 = () => {
    if (totalMonthlyIncome <= 0) {
      showToast('Add an income source first to suggest 50/30/20');
      return;
    }
    setAllocations([
      { id: `al-needs-${Date.now()}`, category: 'Needs (50%)', amount: Math.round(totalMonthlyIncome * 0.5), color: '#3b82f6' },
      { id: `al-wants-${Date.now() + 1}`, category: 'Wants (30%)', amount: Math.round(totalMonthlyIncome * 0.3), color: '#8b5cf6' },
      { id: `al-save-${Date.now() + 2}`, category: 'Savings (20%)', amount: Math.round(totalMonthlyIncome * 0.2), color: '#10b981' },
    ]);
    showToast('Applied 50/30/20 suggested budget');
  };

  const handleAddAlloc = (e: FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(allocAmt);
    if (!allocCat.trim() || !amt || amt <= 0) return;
    setAllocations((prev) => [
      ...prev,
      {
        id: `al-${Date.now()}`,
        category: allocCat.trim(),
        amount: amt,
        color: ALLOC_COLORS[prev.length % ALLOC_COLORS.length],
      },
    ]);
    setAllocCat('');
    setAllocAmt('');
    setShowAllocForm(false);
  };

  const handleLogSpend = (e: FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amountInput);
    if (!amt || amt <= 0) return;
    addTransaction({
      title: titleInput.trim() || selectedCat,
      amount: amt,
      type: 'expense',
      category: selectedCat,
      date: todayKey,
    });
    setAmountInput('');
    setTitleInput('');
    triggerReaction('coin', `Tracked ${fmtMoney(amt)}!`);
    showToast(`Logged ${fmtMoney(amt)} in ${selectedCat}`);
  };

  const handleMarkBillPaid = (bill: BillDef) => {
    const nextPaid = !paidBills[bill.id];
    setPaidBills((prev) => ({ ...prev, [bill.id]: nextPaid }));
    if (nextPaid) {
      addTransaction({
        title: bill.name,
        amount: bill.amount,
        type: 'expense',
        category: 'Home',
        date: todayKey,
      });
      showToast(`Marked ${bill.name} (${fmtMoney(bill.amount)}) as paid`);
    }
  };

  const depositToJar = (jarId: string, amount: number) => {
    const jar = jars.find((j) => j.id === jarId);
    const wasFull = jar ? jar.saved >= jar.target : false;
    const nextSaved = jar ? jar.saved + amount : amount;
    setJars((prev) =>
      prev.map((j) => (j.id === jarId ? { ...j, saved: j.saved + amount } : j))
    );
    setCoinBursts((prev) => ({ ...prev, [jarId]: (prev[jarId] || 0) + 1 }));
    playChime(jar && !wasFull && nextSaved >= jar.target ? 'complete' : 'coin', data.settings.soundEnabled);
    addSavingsEntry({
      label: jar ? jar.title : 'Savings',
      amount,
      date: todayKey,
    });
    if (jar && !wasFull && nextSaved >= jar.target) {
      triggerReaction('celebrate', `${jar.title} goal reached!`);
      showToast(`Saved up to ${fmtMoney(jar.target)} in ${jar.title}! Goal reached!`);
    } else {
      triggerReaction('coin', `Cha-ching! +${fmtMoney(amount)} saved!`);
      showToast(`Dropped +${fmtMoney(amount)} into ${jar?.title || 'jar'}`);
    }
  };

  const openNewJarModal = () => {
    setEditingJar(null);
    setJarTitle('');
    setJarSubtitle('Custom goal');
    setJarTarget(String(jarSteps.defaultTarget));
    setJarSaved('0');
    setJarMonthly(String(jarSteps.defaultMonthly));
    setJarThemeIdx(jars.length % JAR_THEMES.length);
    setJarModalOpen(true);
  };

  const openEditJarModal = (jar: JarState) => {
    setEditingJar(jar);
    setJarTitle(jar.title);
    setJarSubtitle(jar.subtitle);
    setJarTarget(String(jar.target));
    setJarSaved(String(jar.saved));
    setJarMonthly(String(jar.monthly));
    const tIdx = Math.max(0, JAR_THEMES.findIndex((t) => t.color === jar.color));
    setJarThemeIdx(tIdx);
    setJarModalOpen(true);
  };

  const handleSaveJar = (e: FormEvent) => {
    e.preventDefault();
    const title = jarTitle.trim();
    const target = Math.max(1, Number(jarTarget) || jarSteps.defaultTarget);
    const saved = Math.max(0, Number(jarSaved) || 0);
    const monthly = Math.max(1, Number(jarMonthly) || jarSteps.defaultMonthly);
    const t = JAR_THEMES[jarThemeIdx] || JAR_THEMES[0];
    if (!title) return;
    if (editingJar) {
      setJars((prev) =>
        prev.map((j) =>
          j.id === editingJar.id
            ? { ...j, title, subtitle: jarSubtitle.trim() || 'Savings goal', target, saved, monthly, ...t }
            : j
        )
      );
      showToast(`Updated "${title}" jar`);
    } else {
      setJars((prev) => [
        ...prev,
        {
          id: `jar-${Date.now()}`,
          title,
          subtitle: jarSubtitle.trim() || 'Savings goal',
          target,
          saved,
          monthly,
          ...t,
        },
      ]);
      showToast(`Created "${title}" jar`);
    }
    playChime('clay', data.settings.soundEnabled);
    setJarModalOpen(false);
  };

  const handleDeleteJar = (jar: JarState) => {
    setJars((prev) => prev.filter((j) => j.id !== jar.id));
    showToast(`Removed "${jar.title}" jar`);
    setJarModalOpen(false);
  };

  // Build smooth path for 6-month chart (zero-safe)
  const chartPath = useMemo(() => {
    const w = 780;
    const h = 150;
    const maxV = Math.max(100, budget * 1.15, ...sixMonths.vals);
    const minV = 0;
    const pts = sixMonths.vals.map((v, i) => ({
      x: 42 + (i / 5) * (w - 64),
      y: h - 14 - ((Math.max(minV, Math.min(maxV, v)) - minV) / Math.max(1, maxV - minV)) * (h - 30),
      v,
    }));
    let line = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      line += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    const area = `${line} L ${pts[pts.length - 1].x} ${h - 10} L ${pts[0].x} ${h - 10} Z`;
    const budgetY = h - 14 - ((budget - minV) / Math.max(1, maxV - minV)) * (h - 30);
    return { w, h, pts, line, area, budgetY };
  }, [sixMonths.vals, budget]);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* ================================================================= */}
      {/* HEADER: Every coin, counted + Coin Bowler-Hat Buddy               */}
      {/* ================================================================= */}
      <div className="pt-1 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1
              className="text-[40px] sm:text-[48px] font-light leading-[1.04] tracking-[-0.035em]"
              style={{ color: theme.textPrimary }}
            >
              Every coin, counted
            </h1>
            <InteractiveBuddy messages={['Ka-ching!', 'Save smart!', 'Coins up!', 'Nice budget!']}>
              <CoinHatBuddy className="w-12 h-14 shrink-0 -mb-1" />
            </InteractiveBuddy>
          </div>
          <p className="text-[14px] mt-1.5" style={{ color: theme.textSecondary }}>
            This month, today, the bills on their way, and a jar for each dream.
          </p>
        </div>

        {/* Single Fixed Currency Control (applies across ALL Money tabs & boxes) */}
        <label
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-[12px] font-medium shadow-sm"
          style={{
            background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#ffffff',
            borderColor: theme.subtleBorder,
            color: theme.textSecondary,
          }}
        >
          <span>Currency</span>
          <select
            value={activeCur}
            onChange={(e) => changeFixedCurrency(e.target.value)}
            aria-label="Fixed currency for all Money tabs"
            className="bg-transparent font-semibold outline-none cursor-pointer"
            style={{ color: theme.textPrimary }}
          >
            {CURRENCY_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code} style={{ color: '#18181b' }}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* ================================================================= */}
      {/* 3 MATTE CLAY TOP CARDS: Left this month | Next bill | Saved       */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        {/* 1. Left this month (Matte Golden Yellow) */}
        <section
          className="lg:col-span-6 clay-tile clay-matte-yellow p-5 flex flex-col justify-between min-h-[178px]"
          style={{ color: '#1b1a16' }}
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[14.5px] font-medium">
              <Receipt className="w-4 h-4" />
              Left this month
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-black/8 tabular-nums">
              of {fmtMoney(budget)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 my-2">
            <div className="flex items-end gap-3 min-w-0">
              <DotMatrix value={fmtMoney(monthLeft)} dotSize={monthLeft >= 100000 ? 3.2 : monthLeft >= 10000 ? 3.6 : 4.2} gap={monthLeft >= 100000 ? 1.5 : 2} color="#18181b" />
              <div className="text-[12px] leading-tight pb-0.5 opacity-80 shrink-0">
                <p>{daysLeft} days</p>
                <p>to go</p>
              </div>
            </div>
            <CoinFaceBadge className="w-12 h-12 shrink-0" />
          </div>

          {/* 31-day mini bar strip */}
          <div className="flex items-center gap-[3px] my-1.5">
            {Array.from({ length: daysInMonth }, (_, i) => {
              const remaining = i + 1 >= dayNum;
              return (
                <span
                  key={i}
                  className="flex-1 h-4 rounded-[3px]"
                  style={{
                    background: remaining ? '#1b1a16' : 'rgba(130, 88, 12, 0.32)',
                  }}
                />
              );
            })}
          </div>

          <p className="text-[12px] font-medium opacity-80 tabular-nums">
            About {fmtMoney(perDayRemaining)} a day until the end of the month
          </p>
        </section>

        {/* 2. Next bill (Matte Coral Pink) */}
        <section
          className="lg:col-span-3 clay-tile clay-matte-pink p-5 flex flex-col justify-between text-white overflow-hidden min-h-[178px]"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="flex items-center gap-1.5 text-[14.5px] font-medium">
              <Flame className="w-4 h-4" />
              Next bill
            </span>
            <span className="grolan-money-sensitive px-2 py-0.5 rounded-full text-[11px] font-medium bg-white/22 tabular-nums">
              {nextBill ? fmtMoney(nextBill.amount) : fmtMoney(0)}
            </span>
          </div>

          <div className="flex items-end justify-between my-1">
            <div className="flex items-end gap-2">
              <DotMatrix value={nextBill ? nextBill.inDays : 0} dotSize={4} gap={1.9} color="#ffffff" />
              <div className="text-[11.5px] leading-tight pb-0.5 opacity-95">
                <p>days</p>
                <p>to go</p>
              </div>
            </div>
            <FlameBillBuddy className="w-12 h-14 -mb-1 shrink-0" />
          </div>

          <p className="text-[12.5px] font-medium opacity-95 truncate">{nextBill ? nextBill.name : 'No bills added yet'}</p>
        </section>

        {/* 3. Saved (Matte Sky Blue + Paper Sailboat) */}
        <section
          className="lg:col-span-3 clay-tile clay-matte-blue p-5 flex flex-col justify-between text-white overflow-hidden min-h-[178px]"
        >
          {/* Decorative soft wave + tiny paper sailboat */}
          <svg viewBox="0 0 180 80" className="absolute right-0 top-8 w-[140px] h-[64px] pointer-events-none" aria-hidden="true">
            <path d="M 0 56 Q 48 40 96 52 T 180 46 L 180 80 L 0 80 Z" fill="rgba(255,255,255,0.14)" />
            <g transform="translate(108, 12)" className="animate-bob" style={{ animationDuration: '3.2s' }}>
              <path d="M 4 28 L 36 28 L 28 38 L 12 38 Z" fill="#f87171" />
              <path d="M 20 26 L 20 4 L 34 24 Z" fill="#ffffff" />
              <path d="M 18 26 L 18 8 L 6 24 Z" fill="#e0f2fe" />
            </g>
          </svg>

          <div className="relative z-10 flex items-center gap-1.5 text-[14.5px] font-medium">
            <PiggyBank className="w-4 h-4" />
            Saved
          </div>

          <div className="relative z-10 mt-auto pt-3">
            <DotMatrix value={`${savedPct}%`} dotSize={4} gap={1.9} color="#ffffff" />
            <p className="text-[12px] opacity-90 mt-2">of all your jars</p>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* SECOND ROW: Where Month Went Donut | Today's Spend & Receipts     */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Donut Card */}
        <section className="lg:col-span-5 grolan-card p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-[19px] font-normal flex items-center gap-2 tracking-tight" style={{ color: theme.textPrimary }}>
              <PieChart className="w-4.5 h-4.5 text-violet-500" />
              Where {monthName} went
            </h2>
            <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
              {fmtMoney(monthSpent)} of {fmtMoney(budget)} budget · hover a slice
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-5 my-1">
            {/* Donut SVG */}
            <div className="relative w-[178px] h-[178px] shrink-0">
              <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
                <circle
                  cx="90"
                  cy="90"
                  r="64"
                  fill="none"
                  stroke={theme.isDark ? 'rgba(255,255,255,0.08)' : '#eef1f6'}
                  strokeWidth="26"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.key}
                    cx="90"
                    cy="90"
                    r="64"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={hoveredSlice === seg.key ? 30 : 25}
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                    className="transition-all duration-200 cursor-pointer"
                    onMouseEnter={() => setHoveredSlice(seg.key)}
                    onMouseLeave={() => setHoveredSlice(null)}
                    opacity={hoveredSlice && hoveredSlice !== seg.key ? 0.45 : 1}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-[10.5px]" style={{ color: theme.textMuted }}>
                  {hoveredSlice || 'This month'}
                </span>
                <div className="my-0.5">
                  <DotMatrix
                    value={fmtMoney(hoveredSlice ? categoryTotals[hoveredSlice] : monthSpent)}
                    dotSize={2.1}
                    gap={1.1}
                    color={theme.isDark ? '#f8fafc' : '#18181b'}
                  />
                </div>
                <span className="text-[10px] tabular-nums" style={{ color: theme.textMuted }}>
                  {fmtMoney(budget)} budget
                </span>
              </div>
            </div>

            {/* Category Legend */}
            <div className="flex-1 w-full space-y-2 text-[13px]">
              {sortedCats.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onMouseEnter={() => setHoveredSlice(cat.key)}
                  onMouseLeave={() => setHoveredSlice(null)}
                  className="w-full flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="flex items-center gap-2" style={{ color: theme.textPrimary }}>
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: cat.color }} />
                    {cat.label}
                  </span>
                  <span className="tabular-nums font-medium" style={{ color: theme.textSecondary }}>
                    {fmtMoney(Math.round(cat.amount))}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* 3 Inset Mini Dot-Matrix Stat Cards */}
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { label: 'Biggest', dot: '#ca8a04', val: `${biggestPct}%`, sub: biggestCat.label },
              { label: 'Budget used', dot: '#16a34a', val: `${budgetUsedPct}%`, sub: 'this month' },
              { label: 'Per day', dot: '#2563eb', val: fmtMoney(dailyBudget), sub: 'on average' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl p-3 flex flex-col gap-1.5"
                style={{
                  background: theme.isDark ? 'rgba(255,255,255,0.05)' : '#f8f9fc',
                }}
              >
                <span className="text-[11px] flex items-center gap-1.5" style={{ color: theme.textSecondary }}>
                  <span className="w-2 h-2 rounded-full" style={{ background: stat.dot }} />
                  {stat.label}
                </span>
                <DotMatrix
                  value={stat.val}
                  dotSize={2.7}
                  gap={1.4}
                  color={theme.isDark ? '#f8fafc' : '#18181b'}
                />
                <span className="text-[11px]" style={{ color: theme.textMuted }}>{stat.sub}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Today's Spend Logger & Receipts Card */}
        <section className="lg:col-span-7 grolan-card p-5 sm:p-6 flex flex-col gap-4">
          <div>
            <h2 className="text-[19px] font-normal flex items-center gap-2 tracking-tight" style={{ color: theme.textPrimary }}>
              <Receipt className="w-4.5 h-4.5 text-rose-500" />
              Today’s spend
            </h2>
            <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
              {fmtMoney(spentToday)} spent of {fmtMoney(dailyBudget)} a day
            </p>
          </div>

          {/* Mint Left-to-spend banner */}
          <div
            className="rounded-2xl p-4"
            style={{
              background: theme.isDark ? 'rgba(16, 185, 129, 0.14)' : '#e7f8ef',
            }}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] font-medium text-emerald-700 dark:text-emerald-300">
                  Left to spend today
                </p>
                <div className="mt-2">
                  <DotMatrix
                    value={fmtMoney(leftToday)}
                    dotSize={leftToday >= 10000 ? 3.2 : 4}
                    gap={leftToday >= 10000 ? 1.5 : 1.9}
                    color={theme.isDark ? '#f8fafc' : '#18181b'}
                  />
                </div>
              </div>
              <div className="text-right text-[11.5px] leading-tight" style={{ color: theme.textSecondary }}>
                <p className="font-semibold tabular-nums">{todayPct}%</p>
                <p>used</p>
              </div>
            </div>

            {/* Multi-segment bar */}
            <div className="mt-3.5 h-2 rounded-full bg-white/80 dark:bg-white/10 overflow-hidden flex gap-0.5">
              {dailyBudget > 0 && todayExpenses.slice(0, 5).map((tx) => {
                const cat = SPEND_CATS.find((c) => tx.category.toLowerCase().includes(c.key.toLowerCase())) || SPEND_CATS[0];
                const wPct = Math.min(100, (tx.amount / dailyBudget) * 100);
                return (
                  <span
                    key={tx.id}
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(3, wPct)}%`, background: cat.color }}
                  />
                );
              })}
            </div>
          </div>

          {/* Inline Spend Logger Form */}
          <form onSubmit={handleLogSpend} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <input
              type="number"
              step={activeCur === 'LKR' || activeCur === 'INR' ? '1' : '0.01'}
              min="0"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder={`${curPrefix}0`}
              aria-label="Amount spent"
              className="w-28 rounded-full px-4 py-2.5 text-[13.5px] tabular-nums focus:outline-none"
              style={{
                background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#f4f6f9',
                color: theme.textPrimary,
              }}
            />
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="What was it?"
              aria-label="Expense description"
              className="flex-1 min-w-[140px] rounded-full px-4 py-2.5 text-[13.5px] focus:outline-none"
              style={{
                background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#f4f6f9',
                color: theme.textPrimary,
              }}
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full text-[13.5px] font-medium cursor-pointer transition-transform active:scale-95 shrink-0"
              style={{
                background: amountInput ? '#18181b' : theme.isDark ? 'rgba(255,255,255,0.18)' : '#747880',
                color: '#ffffff',
              }}
            >
              Log
            </button>
          </form>

          {/* Category filter pills */}
          <div className="flex flex-wrap gap-1.5">
            {SPEND_CATS.map((cat) => {
              const active = selectedCat === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setSelectedCat(cat.key)}
                  className="px-3 py-1 rounded-full text-[12px] font-medium flex items-center gap-1.5 cursor-pointer transition-all"
                  style={
                    active
                      ? { background: cat.color, color: '#ffffff' }
                      : {
                          background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#f5f6f9',
                          color: theme.textPrimary,
                        }
                  }
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ background: active ? '#ffffff' : cat.color }}
                  />
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Receipts list */}
          <div className="flex-1 flex flex-col">
            <div className="flex items-center justify-between text-[12px] mb-2" style={{ color: theme.textMuted }}>
              <span>Receipts</span>
              <span className="tabular-nums">{todayExpenses.length} today</span>
            </div>

            <div className="divide-y" style={{ borderColor: theme.subtleBorder }}>
              {todayExpenses.map((tx) => {
                const cat = SPEND_CATS.find((c) => tx.category.toLowerCase().includes(c.key.toLowerCase())) || SPEND_CATS[0];
                const isReal = !['r1', 'r2', 'r3'].includes(tx.id);
                return (
                  <div
                    key={tx.id}
                    className="py-2.5 flex items-center gap-3 group"
                    style={{ borderColor: theme.subtleBorder }}
                  >
                    <span
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-[13px] font-semibold shrink-0"
                      style={{ background: cat.soft, color: cat.color }}
                    >
                      {cat.letter}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-medium truncate" style={{ color: theme.textPrimary }}>
                        {tx.title}
                      </p>
                      <p className="text-[11.5px]" style={{ color: theme.textMuted }}>
                        Today · {tx.category}
                      </p>
                    </div>
                    <span className="text-[14px] font-medium tabular-nums shrink-0" style={{ color: theme.textPrimary }}>
                      -{fmtMoney(tx.amount)}
                    </span>
                    {isReal && (
                      <button
                        type="button"
                        onClick={() => deleteTransaction(tx.id)}
                        aria-label="Delete receipt"
                        className="p-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        style={{ color: theme.textMuted }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* INCOME SETUP & BUDGET ALLOCATION (Manual or Suggested 50/30/20)   */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* Income Setup */}
        <section className="grolan-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
                <Wallet className="w-4 h-4 text-emerald-600" />
                Income Setup
              </h2>
              <p className="text-[12px] mt-0.5 tabular-nums grolan-money-sensitive" style={{ color: theme.textMuted }}>
                Est. monthly: {fmtMoney(Math.round(totalMonthlyIncome))} ({activeCur})
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={activeCur}
                onChange={(e) => changeFixedCurrency(e.target.value)}
                title="Fixed currency across all Money tabs"
                className="sunny-input rounded-full px-2.5 py-1 text-[11px] font-semibold outline-none"
              >
                {CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>{opt.label}</option>
                ))}
              </select>
            <button
              type="button"
              onClick={() => setShowIncomeForm((v) => !v)}
              className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#18181b] text-white cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add income
            </button>
            </div>
          </div>

          {showIncomeForm && (
            <form onSubmit={handleAddIncome} className="p-3.5 rounded-2xl space-y-2" style={{ background: theme.isDark ? 'rgba(255,255,255,0.06)' : '#f4f6fa' }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input type="text" value={incName} onChange={(e) => setIncName(e.target.value)} placeholder="Income name" className="sunny-input rounded-xl px-3 py-2 text-xs" />
                <input type="text" value={incSource} onChange={(e) => setIncSource(e.target.value)} placeholder="Source (e.g. Salary, Freelance)" className="sunny-input rounded-xl px-3 py-2 text-xs" />
                <input type="number" step="0.01" min="0" value={incAmount} onChange={(e) => setIncAmount(e.target.value)} placeholder="Amount" className="sunny-input rounded-xl px-3 py-2 text-xs" />
                <div className="flex gap-1.5">
                  <select value={incCurrency} onChange={(e) => setIncCurrency(e.target.value)} className="sunny-input rounded-xl px-2 py-2 text-xs w-20">
                    <option value="USD">USD</option>
                    <option value="LKR">LKR</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="INR">INR</option>
                  </select>
                  <select value={incFreq} onChange={(e) => setIncFreq(e.target.value as IncomeEntry['frequency'])} className="sunny-input flex-1 rounded-xl px-2 py-2 text-xs">
                    <option value="monthly">Monthly</option>
                    <option value="biweekly">Biweekly</option>
                    <option value="weekly">Weekly</option>
                    <option value="once">One-time</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowIncomeForm(false)} className="px-3 py-1.5 rounded-full text-xs cursor-pointer" style={{ color: theme.textMuted }}>Cancel</button>
                <button type="submit" className="px-4 py-1.5 rounded-full text-xs font-medium bg-emerald-600 text-white cursor-pointer">Save</button>
              </div>
            </form>
          )}

          {incomes.length === 0 ? (
            <p className="text-[13px] py-6 text-center rounded-2xl border border-dashed" style={{ color: theme.textMuted, borderColor: theme.subtleBorder }}>
              No income sources logged yet. Add salary, allowance, or side income to set your real budget.
            </p>
          ) : (
            <div className="divide-y" style={{ borderColor: theme.subtleBorder }}>
              {incomes.map((inc) => (
                <div key={inc.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[13.5px] font-medium" style={{ color: theme.textPrimary }}>{inc.name}</p>
                    <p className="text-[11px] capitalize" style={{ color: theme.textMuted }}>{inc.source} · {inc.frequency}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[13.5px] font-semibold tabular-nums text-emerald-600 grolan-money-sensitive text-right">
                      +{fmtMoney(inc.amount)}
                    </span>
                    <button type="button" onClick={() => setIncomes((prev) => prev.filter((x) => x.id !== inc.id))} className="p-1 text-rose-500 opacity-70 hover:opacity-100 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Budget Allocation */}
        <section className="grolan-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
                <PieChart className="w-4 h-4 text-violet-500" />
                Budget Allocation
              </h2>
              <p className={`text-[12px] mt-0.5 tabular-nums grolan-money-sensitive ${overAllocated ? 'text-rose-600 font-semibold' : ''}`} style={!overAllocated ? { color: theme.textMuted } : undefined}>
                Allocated: {fmtMoney(totalAllocated)} {totalMonthlyIncome > 0 ? `/ ${fmtMoney(Math.round(totalMonthlyIncome))}` : ''}
                {overAllocated && ' · Over-allocated!'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleApply503020}
                className="px-3 py-1.5 rounded-full text-[11.5px] font-medium cursor-pointer"
                style={{ background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#f2f4f8', color: theme.textPrimary }}
              >
                50/30/20
              </button>
              <button
                type="button"
                onClick={() => setShowAllocForm((v) => !v)}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#18181b] text-white cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>

          {showAllocForm && (
            <form onSubmit={handleAddAlloc} className="flex flex-wrap gap-2 p-3 rounded-2xl" style={{ background: theme.isDark ? 'rgba(255,255,255,0.06)' : '#f4f6fa' }}>
              <input type="text" value={allocCat} onChange={(e) => setAllocCat(e.target.value)} placeholder="Category name" className="sunny-input flex-1 min-w-[140px] rounded-xl px-3 py-2 text-xs" />
              <input type="number" min="1" value={allocAmt} onChange={(e) => setAllocAmt(e.target.value)} placeholder="Amount" className="sunny-input w-28 rounded-xl px-3 py-2 text-xs" />
              <button type="submit" className="px-4 py-2 rounded-xl text-xs font-medium bg-violet-600 text-white cursor-pointer">Save</button>
            </form>
          )}

          {allocations.length === 0 ? (
            <p className="text-[13px] py-6 text-center rounded-2xl border border-dashed" style={{ color: theme.textMuted, borderColor: theme.subtleBorder }}>
              Create unlimited budget categories manually or tap 50/30/20 once you add income.
            </p>
          ) : (
            <div className="space-y-2.5">
              {allocations.map((a) => {
                const pct = totalMonthlyIncome > 0 ? Math.min(100, Math.round((a.amount / totalMonthlyIncome) * 100)) : 0;
                return (
                  <div key={a.id} className="space-y-1">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="flex items-center gap-2 font-medium" style={{ color: theme.textPrimary }}>
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: a.color }} />
                        {a.category}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums grolan-money-sensitive" style={{ color: theme.textSecondary }}>
                          {fmtMoney(a.amount)}{totalMonthlyIncome > 0 ? ` (${pct}%)` : ''}
                        </span>
                        <button type="button" onClick={() => setAllocations((prev) => prev.filter((x) => x.id !== a.id))} className="text-rose-500 opacity-60 hover:opacity-100 cursor-pointer">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: theme.isDark ? 'rgba(255,255,255,0.08)' : '#eef1f6' }}>
                      <div className="h-full rounded-full" style={{ width: `${Math.max(6, pct)}%`, background: a.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* ================================================================= */}
      {/* THIRD ROW: Editable Bills & Subscriptions Strip & Grid            */}
      {/* ================================================================= */}
      <section className="grolan-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[19px] font-normal flex items-center gap-2 tracking-tight" style={{ color: theme.textPrimary }}>
              <Bell className="w-4.5 h-4.5 text-amber-600" />
              Bills &amp; subscriptions
            </h2>
            <p className="text-[12px] mt-0.5 tabular-nums grolan-money-sensitive" style={{ color: theme.textMuted }}>
              {fmtMoney(totalBillsMonthly)} a month · subscriptions {fmtMoney(totalSubsMonthly)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowBillForm((v) => !v)}
            className="px-4 py-1.5 rounded-full text-xs font-medium bg-[#18181b] text-white cursor-pointer flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add bill
          </button>
        </div>

        {showBillForm && (
          <form onSubmit={handleAddBill} className="p-3.5 rounded-2xl grid grid-cols-1 sm:grid-cols-4 gap-2 items-center" style={{ background: theme.isDark ? 'rgba(255,255,255,0.06)' : '#f4f6fa' }}>
            <input type="text" value={billName} onChange={(e) => setBillName(e.target.value)} placeholder="Bill / subscription name" className="sunny-input rounded-xl px-3 py-2 text-xs" />
            <input type="number" step="0.01" min="0" value={billAmount} onChange={(e) => setBillAmount(e.target.value)} placeholder="Amount" className="sunny-input rounded-xl px-3 py-2 text-xs" />
            <input type="number" min="0" max="365" value={billInDays} onChange={(e) => setBillInDays(e.target.value)} placeholder="Due in days" className="sunny-input rounded-xl px-3 py-2 text-xs" />
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs cursor-pointer" style={{ color: theme.textSecondary }}>
                <input type="checkbox" checked={billRecurring} onChange={(e) => setBillRecurring(e.target.checked)} />
                Recurring
              </label>
              <button type="submit" className="px-4 py-2 rounded-xl text-xs font-medium bg-amber-600 text-white cursor-pointer">Save</button>
            </div>
          </form>
        )}

        {/* Horizontal 18-day pill timeline */}
        <div className="flex items-end gap-2 overflow-x-auto pb-2 pt-8">
          {billDaysStrip.map((d) => (
            <div key={d.dk} className="relative flex flex-col items-center shrink-0">
              {d.dueBill && (
                <span
                  className="absolute -top-8 w-7 h-7 rounded-full text-[11px] font-semibold flex items-center justify-center shadow-sm"
                  style={{
                    background: d.dueBill.badgeText,
                    color: '#ffffff',
                  }}
                  title={`${d.dueBill.name} · ${fmtMoney(d.dueBill.amount)}`}
                >
                  {d.dueBill.badge}
                </span>
              )}
              <div
                className="w-11 h-14 rounded-2xl flex flex-col items-center justify-center leading-tight tabular-nums"
                style={
                  d.isToday
                    ? { background: '#16181c', color: '#ffffff' }
                    : d.dueBill
                      ? { background: '#fef0b8', color: '#18181b' }
                      : {
                          background: theme.isDark ? 'rgba(255,255,255,0.06)' : '#f5f6fa',
                          color: theme.textPrimary,
                        }
                }
              >
                <span className="text-[10.5px] opacity-70">{d.wk}</span>
                <span className="text-[14px] font-semibold">{d.day}</span>
              </div>
              {d.monthTag && (
                <span className="text-[9.5px] font-semibold mt-1" style={{ color: theme.textMuted }}>
                  {d.monthTag}
                </span>
              )}
            </div>
          ))}
        </div>

        {/* 3-Column Bill Cards */}
        {bills.length === 0 ? (
          <p className="text-[13px] py-6 text-center rounded-2xl border border-dashed" style={{ color: theme.textMuted, borderColor: theme.subtleBorder }}>
            No bills or subscriptions added yet. Add recurring payments to track upcoming due dates.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3">
            {bills.map((bill) => {
              const paid = Boolean(paidBills[bill.id]);
              return (
                <div
                  key={bill.id}
                  className={`flex items-center gap-3 py-2.5 border-b ${bill.archived ? 'opacity-45' : ''}`}
                  style={{ borderColor: theme.subtleBorder }}
                >
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-[13px] font-semibold shrink-0"
                    style={{ background: bill.badgeBg, color: bill.badgeText }}
                  >
                    {bill.recurring ? <Repeat className="w-4 h-4" /> : bill.badge}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className={`text-[14px] font-medium truncate ${paid || bill.archived ? 'line-through opacity-50' : ''}`} style={{ color: theme.textPrimary }}>
                      {bill.name}
                    </p>
                    <p className="text-[11.5px] tabular-nums grolan-money-sensitive" style={{ color: theme.textMuted }}>
                      {bill.archived ? 'Cancelled' : `Due in ${bill.inDays}d`} · {fmtMoney(bill.amount)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleMarkBillPaid(bill)}
                    className="px-3 py-1 rounded-full text-[11.5px] font-medium shrink-0 cursor-pointer flex items-center gap-1"
                    style={
                      paid
                        ? { background: '#dcfce7', color: '#15803d' }
                        : {
                            background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#f2f4f8',
                            color: theme.textPrimary,
                          }
                    }
                  >
                    {paid && <Check className="w-3 h-3" />}
                    {paid ? 'Paid' : 'Pay'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleArchiveBill(bill.id)}
                    title={bill.archived ? 'Restore bill' : 'Cancel / archive'}
                    className="p-1 cursor-pointer"
                    style={{ color: theme.textMuted }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteBill(bill.id)}
                    title="Delete bill"
                    className="p-1 text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ================================================================= */}
      {/* FOURTH ROW: Editable Glass Savings Jars (Tap jar to drop +$1)     */}
      {/* ================================================================= */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <h2 className="text-[18px] font-normal flex items-center gap-2" style={{ color: theme.textPrimary }}>
              <PiggyBank className="w-4.5 h-4.5 text-emerald-600" />
              Savings jars
            </h2>
            <p className="text-[12px]" style={{ color: theme.textMuted }}>
              Tap any jar to drop a coin (+{fmtMoney(jarSteps.tap)}), or edit goals anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewJarModal}
            className="px-4 py-2 rounded-full text-[12.5px] font-medium flex items-center gap-1.5 cursor-pointer clay-pill transition-transform active:scale-95"
            style={{
              background: theme.isDark ? '#ffe029' : '#18181b',
              color: theme.isDark ? '#18181b' : '#ffffff',
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            New jar
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {jars.map((jar) => {
            const pct = Math.min(100, Math.round((jar.saved / Math.max(1, jar.target)) * 100));
            const reached = jar.saved >= jar.target;
            const fillHeight = Math.max(18, Math.min(126, (pct / 100) * 126));
            const coins = Math.max(3, Math.min(10, Math.round(pct / 10)));
            const burstTick = coinBursts[jar.id] || 0;
            return (
              <section key={jar.id} className="grolan-card p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[17px] font-normal flex items-center gap-1.5 min-w-0" style={{ color: theme.textPrimary }}>
                      <PiggyBank className="w-4 h-4 shrink-0" style={{ color: jar.color }} />
                      <span className="truncate">{jar.title}</span>
                    </h3>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[12.5px] font-semibold tabular-nums mr-1" style={{ color: jar.color }}>
                        {pct}%
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditJarModal(jar)}
                        aria-label={`Edit ${jar.title}`}
                        className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                        style={{ color: theme.textMuted }}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[11.5px] mt-0.5 flex items-center flex-wrap gap-1" style={{ color: theme.textMuted }}>
                    <span>{jar.subtitle}</span>
                    {jar.planLink && (
                      <button
                        type="button"
                        onClick={() => setActivePage('plans')}
                        className="inline-flex items-center gap-0.5 font-medium hover:underline cursor-pointer"
                        style={{ color: theme.textPrimary }}
                      >
                        · Goal in Plans <ArrowUpRight className="w-3 h-3" />
                      </button>
                    )}
                  </p>
                </div>

                {/* Clickable Illustrated Glass Jar SVG (currency-scaled coin drop) */}
                <button
                  type="button"
                  onClick={() => depositToJar(jar.id, jarSteps.tap)}
                  title={`Tap to drop +${fmtMoney(jarSteps.tap)} into ${jar.title}`}
                  className="relative rounded-2xl py-3 flex items-center justify-center cursor-pointer group overflow-hidden transition-transform active:scale-[0.98]"
                  style={{ background: theme.isDark ? 'rgba(255,255,255,0.04)' : jar.soft }}
                >
                  {/* Falling Gold Coins Burst */}
                  {burstTick > 0 && (
                    <div key={burstTick} className="pointer-events-none absolute inset-x-0 top-1 flex justify-center z-20">
                      {[0, 1, 2].map((c) => (
                        <span
                          key={c}
                          className="animate-coin-drop absolute min-w-[26px] h-6 px-1 rounded-full border-2 flex items-center justify-center text-[9px] font-bold shadow-md tabular-nums"
                          style={{
                            left: `calc(50% + ${(c - 1) * 20}px - 13px)`,
                            animationDelay: `${c * 70}ms`,
                            background: 'linear-gradient(145deg, #fef08a 0%, #f59e0b 100%)',
                            borderColor: '#ca8a04',
                            color: '#78350f',
                          }}
                        >
                          {jarSteps.coinLabel}
                        </span>
                      ))}
                    </div>
                  )}

                  <svg viewBox="0 0 180 185" className="w-[154px] h-[160px] transition-transform group-hover:scale-[1.03]" aria-label={`${jar.title} savings jar ${pct}% full`}>
                    <defs>
                      <clipPath id={`jar-clip-${jar.id}`}>
                        <rect x="40" y="34" width="100" height="136" rx="22" />
                      </clipPath>
                    </defs>
                    {/* Lid */}
                    <rect x="52" y="10" width="76" height="16" rx="6" fill={jar.lidColor} />
                    <rect x="46" y="24" width="88" height="10" rx="4" fill={jar.color} opacity="0.7" />
                    {/* Glass body */}
                    <rect
                      x="40"
                      y="34"
                      width="100"
                      height="136"
                      rx="22"
                      fill={theme.isDark ? 'rgba(255,255,255,0.08)' : '#ffffff'}
                      stroke={jar.color}
                      strokeWidth="2.5"
                      strokeOpacity="0.45"
                    />
                    {/* Liquid fill + stacked coins */}
                    <g clipPath={`url(#jar-clip-${jar.id})`}>
                      <rect
                        x="38"
                        y={170 - fillHeight}
                        width="104"
                        height={fillHeight + 12}
                        fill={jar.color}
                        opacity="0.82"
                        style={{ transition: 'y 320ms ease, height 320ms ease' }}
                      />
                      {/* Surface highlight */}
                      <ellipse cx="90" cy={170 - fillHeight} rx="50" ry="6" fill="#ffffff" opacity="0.3" />
                      {/* Gold coins piled at bottom */}
                      {Array.from({ length: coins }, (_, c) => {
                        const row = Math.floor(c / 4);
                        const col = c % 4;
                        return (
                          <ellipse
                            key={c}
                            cx={60 + col * 20 + (row % 2) * 8}
                            cy={160 - row * 7}
                            rx="11"
                            ry="4.5"
                            fill="#facc15"
                            stroke="#ca8a04"
                            strokeWidth="1"
                          />
                        );
                      })}
                    </g>
                    {/* Tilted white jar sticker label */}
                    <g transform="rotate(-7 90 100)">
                      <rect x="60" y="84" width="60" height="32" rx="6" fill="#ffffff" stroke="rgba(0,0,0,0.08)" />
                      <text x="90" y="99" textAnchor="middle" className="text-[9.5px] font-semibold tabular-nums" fill="#18181b">
                        {fmtMoney(jar.saved)}
                      </text>
                      <text x="90" y="110" textAnchor="middle" className="text-[7.5px] tabular-nums" fill="#64748b">
                        of {fmtMoney(jar.target)}
                      </text>
                    </g>
                    {/* Side glass gloss */}
                    <rect x="49" y="46" width="6" height="106" rx="3" fill="#ffffff" opacity="0.38" />
                  </svg>
                  <span className="absolute bottom-2 right-2.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/85 text-slate-700 shadow-sm tabular-nums">
                    Tap +{fmtMoney(jarSteps.tap)}
                  </span>
                </button>

                {/* Goal reached celebration banner */}
                {reached && (
                  <div className="rounded-xl px-3 py-2 flex items-center gap-1.5 text-[11.5px] font-semibold bg-amber-100 text-amber-900 border border-amber-200">
                    <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                    Saved up to {fmtMoney(jar.target)}! Goal reached!
                  </div>
                )}

                {/* Progress bar + label */}
                <div>
                  <div className="h-1.5 rounded-full overflow-hidden mb-1.5" style={{ background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#e7ebf2' }}>
                    <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, background: jar.color }} />
                  </div>
                  <div className="flex items-center justify-between text-[12px] tabular-nums">
                    <span style={{ color: theme.textPrimary }}>
                      <strong>{fmtMoney(jar.saved)}</strong>{' '}
                      <span style={{ color: theme.textMuted }}>of {fmtMoney(jar.target)}</span>
                    </span>
                    <span style={{ color: theme.textMuted }}>{fmtMoney(jar.monthly)} / month</span>
                  </div>
                </div>

                {/* Quick deposit pills (scaled per fixed currency) */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => depositToJar(jar.id, jarSteps.tap)}
                    className="px-2.5 py-1.5 rounded-full text-[11.5px] font-medium cursor-pointer transition-transform active:scale-95 clay-pill tabular-nums"
                    style={{
                      background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#f3f5f8',
                      color: theme.textPrimary,
                    }}
                  >
                    +{fmtMoney(jarSteps.tap)}
                  </button>
                  <button
                    type="button"
                    onClick={() => depositToJar(jar.id, jarSteps.mid)}
                    className="px-2.5 py-1.5 rounded-full text-[11.5px] font-medium cursor-pointer transition-transform active:scale-95 clay-pill tabular-nums"
                    style={{
                      background: theme.isDark ? 'rgba(255,255,255,0.1)' : '#f3f5f8',
                      color: theme.textPrimary,
                    }}
                  >
                    +{fmtMoney(jarSteps.mid)}
                  </button>
                  <button
                    type="button"
                    onClick={() => depositToJar(jar.id, jar.monthly)}
                    className="flex-1 py-1.5 px-3 rounded-full text-[11.5px] font-medium text-white cursor-pointer transition-transform active:scale-95 tabular-nums clay-pill"
                    style={{ background: jar.color }}
                  >
                    + {fmtMoney(jar.monthly)}
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {/* Create / Edit Jar Modal */}
      {jarModalOpen && (
        <div
          className="fixed inset-0 z-[90] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setJarModalOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveJar}
            className="w-full max-w-md rounded-[28px] p-6 space-y-4 shadow-2xl"
            style={{
              background: theme.isDark ? '#1a2033' : '#ffffff',
              color: theme.textPrimary,
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-medium">
                {editingJar ? 'Edit savings jar' : 'New savings jar'}
              </h3>
              <button
                type="button"
                onClick={() => setJarModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                style={{ background: theme.subtleBg, color: theme.textSecondary }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <input
                required
                type="text"
                value={jarTitle}
                onChange={(e) => setJarTitle(e.target.value)}
                placeholder="Jar name (e.g., Camera fund)"
                className="w-full rounded-xl px-3.5 py-2.5 text-[13.5px] border outline-none"
                style={{ background: theme.inputBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
              />
              <input
                type="text"
                value={jarSubtitle}
                onChange={(e) => setJarSubtitle(e.target.value)}
                placeholder="Note or target date"
                className="w-full rounded-xl px-3.5 py-2 text-[13px] border outline-none"
                style={{ background: theme.inputBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
              />
              <div className="grid grid-cols-3 gap-2">
                <label className="text-[11px]" style={{ color: theme.textMuted }}>
                  Goal ({curPrefix.trim()})
                  <input
                    required
                    type="number"
                    min="1"
                    value={jarTarget}
                    onChange={(e) => setJarTarget(e.target.value)}
                    className="mt-1 w-full rounded-xl px-3 py-2 text-[13px] border outline-none tabular-nums"
                    style={{ background: theme.inputBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
                  />
                </label>
                <label className="text-[11px]" style={{ color: theme.textMuted }}>
                  Saved ({curPrefix.trim()})
                  <input
                    required
                    type="number"
                    min="0"
                    value={jarSaved}
                    onChange={(e) => setJarSaved(e.target.value)}
                    className="mt-1 w-full rounded-xl px-3 py-2 text-[13px] border outline-none tabular-nums"
                    style={{ background: theme.inputBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
                  />
                </label>
                <label className="text-[11px]" style={{ color: theme.textMuted }}>
                  Monthly ({curPrefix.trim()})
                  <input
                    required
                    type="number"
                    min="1"
                    value={jarMonthly}
                    onChange={(e) => setJarMonthly(e.target.value)}
                    className="mt-1 w-full rounded-xl px-3 py-2 text-[13px] border outline-none tabular-nums"
                    style={{ background: theme.inputBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
                  />
                </label>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <span className="text-[11.5px] mr-1" style={{ color: theme.textMuted }}>Color</span>
                {JAR_THEMES.map((t, idx) => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => setJarThemeIdx(idx)}
                    className="w-7 h-7 rounded-full cursor-pointer border-2 transition-transform hover:scale-110"
                    style={{
                      background: t.color,
                      borderColor: jarThemeIdx === idx ? theme.textPrimary : 'transparent',
                    }}
                    title={t.label}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              {editingJar ? (
                <button
                  type="button"
                  onClick={() => handleDeleteJar(editingJar)}
                  className="px-3 py-2 rounded-full text-[12px] font-medium text-rose-600 hover:bg-rose-50 cursor-pointer flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="px-5 py-2 rounded-full text-[13px] font-medium cursor-pointer clay-pill"
                style={{ background: '#18181b', color: '#ffffff' }}
              >
                {editingJar ? 'Save jar' : 'Create jar'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================================================================= */}
      {/* FIFTH ROW (Screenshot 4): Six months of spending chart            */}
      {/* ================================================================= */}
      <section className="grolan-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-[19px] font-normal flex items-center gap-2 tracking-tight" style={{ color: theme.textPrimary }}>
              <TrendingDown className="w-4.5 h-4.5 text-blue-600" />
              Six months of spending
            </h2>
            <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
              Averaging {fmtMoney(sixMonths.avg)} a month · {monthName.slice(0, 3)} is{' '}
              <span className={sixMonths.diffPct >= 0 ? 'text-emerald-600 font-medium' : 'text-rose-600 font-medium'}>
                {Math.abs(sixMonths.diffPct)}% {sixMonths.diffPct >= 0 ? 'under' : 'over'}
              </span>{' '}
              budget
            </p>
          </div>
          <div className="flex items-center gap-4 text-[12px]" style={{ color: theme.textSecondary }}>
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-1 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 inline-block" />
              Spent
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 border-t-2 border-dashed border-rose-500 inline-block" />
              Budget
            </span>
          </div>
        </div>

        <svg viewBox={`0 0 ${chartPath.w} ${chartPath.h}`} className="w-full h-[180px]" aria-label="Six months of spending chart">
          <defs>
            <linearGradient id="spend-curve-stroke" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="55%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#a855f7" />
            </linearGradient>
            <linearGradient id="spend-curve-area" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Dynamic Horizontal Y grid labels synced to fixed currency */}
          {(() => {
            const maxV = Math.max(100, budget * 1.15, ...sixMonths.vals);
            return [1, 0.66, 0.33, 0].map((ratio) => {
              const v = Math.round(maxV * ratio);
              const y = chartPath.h - 14 - ratio * (chartPath.h - 30);
              return (
                <g key={ratio}>
                  <line x1="42" y1={y} x2={chartPath.w - 18} y2={y} stroke={theme.isDark ? 'rgba(255,255,255,0.08)' : '#e7ebf3'} />
                  <text x="2" y={y + 4} className="text-[9.5px] tabular-nums" fill={theme.textMuted}>
                    {formatShortTick(v, activeCur)}
                  </text>
                </g>
              );
            });
          })()}

          {/* Budget dashed line */}
          <line
            x1="42"
            y1={chartPath.budgetY}
            x2={chartPath.w - 18}
            y2={chartPath.budgetY}
            stroke="#ef4444"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          <text
            x={chartPath.w - 18}
            y={chartPath.budgetY - 7}
            textAnchor="end"
            className="text-[10.5px] font-medium"
            fill="#ef4444"
          >
            Budget {fmtMoney(budget)}
          </text>

          {/* Smooth area & curve */}
          <path d={chartPath.area} fill="url(#spend-curve-area)" />
          <path d={chartPath.line} fill="none" stroke="url(#spend-curve-stroke)" strokeWidth="3.5" strokeLinecap="round" />

          {/* Glowing nodes */}
          {chartPath.pts.map((p, idx) => {
            const over = p.v > budget;
            return (
              <circle
                key={idx}
                cx={p.x}
                cy={p.y}
                r="6"
                fill="#ffffff"
                stroke={over ? '#ef4444' : idx === 5 ? '#a855f7' : '#6366f1'}
                strokeWidth="3"
              />
            );
          })}
        </svg>
      </section>
    </div>
  );
}
