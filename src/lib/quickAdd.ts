import { EventCategory, MoodType, PageId, PriorityType } from '../types/planner';
import { addDays, toDateKey } from './dates';

export type QuickAddResult =
  | { kind: 'navigate'; page: PageId; label: string }
  | { kind: 'water'; count: number; label: string }
  | { kind: 'study'; hours: number; label: string }
  | { kind: 'savings'; labelText: string; amount: number; label: string }
  | { kind: 'assignment'; title: string; subject: string; dueDate: string; label: string }
  | { kind: 'mood'; mood: MoodType; label: string }
  | { kind: 'transaction'; title: string; amount: number; txType: 'income' | 'expense'; category: string; label: string }
  | { kind: 'book'; title: string; author: string; label: string }
  | { kind: 'shopping'; title: string; label: string }
  | { kind: 'chore'; title: string; label: string }
  | { kind: 'journal'; title: string; body: string; label: string }
  | { kind: 'task'; title: string; hour: number; priority: PriorityType; category: EventCategory; label: string };

const MONEY_RE = /\$(\d+(?:\.\d{1,2})?)/;
const TIME_RE = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i;
const HOUR_24_RE = /\b([01]?\d|2[0-3]):([0-5]\d)\b/;

function inferCategory(text: string): EventCategory {
  const lower = text.toLowerCase();
  if (/gym|run|walk|yoga|swim|workout|doctor|sleep|stretch|hike/.test(lower)) return 'health';
  if (/mom|dad|family|kids|dinner|grocer|home|laundry/.test(lower)) return 'family';
  if (/paint|sketch|design|write|music|read|photo|studio|journal/.test(lower)) return 'creative';
  if (/meet|sync|email|deck|call|review|deploy|report|client|work|study/.test(lower)) return 'work';
  return 'personal';
}

function inferExpenseCategory(text: string): string {
  const lower = text.toLowerCase();
  if (/coffee|lunch|dinner|cafe|tea|grocer|food|snack|bakery|pizza/.test(lower)) return 'Food';
  if (/uber|bus|train|gas|flight|parking|metro/.test(lower)) return 'Transport';
  if (/book|movie|concert|art|plant|gift|game/.test(lower)) return 'Leisure';
  if (/rent|electric|water|bill|internet|phone/.test(lower)) return 'Home';
  if (/gym|pharmacy|health|yoga/.test(lower)) return 'Health';
  if (/salary|freelance|bonus|refund|payout|income/.test(lower)) return 'Income';
  return 'Everyday';
}

function inferDueDate(text: string): string {
  const lower = text.toLowerCase();
  const today = toDateKey();
  if (/\btoday\b/.test(lower)) return today;
  if (/\btomorrow\b/.test(lower)) return addDays(today, 1);

  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  for (let i = 0; i < days.length; i++) {
    if (lower.includes(days[i])) {
      const now = new Date();
      let diff = i - now.getDay();
      if (diff <= 0) diff += 7;
      return addDays(today, diff);
    }
  }
  const inDays = lower.match(/\bin\s+(\d{1,2})\s*d(?:ays?)?\b/);
  if (inDays) return addDays(today, parseInt(inDays[1], 10));
  return addDays(today, 3);
}

function inferSubject(text: string): string {
  const lower = text.toLowerCase();
  if (/bio|cell|dna/.test(lower)) return 'Biology';
  if (/chem|acid|lab/.test(lower)) return 'Chemistry';
  if (/calc|math|algebra|stats/.test(lower)) return 'Mathematics';
  if (/phys|optics|quantum/.test(lower)) return 'Physics';
  if (/hist|essay|lit|eng/.test(lower)) return 'Humanities';
  if (/cs|code|algo|python|data/.test(lower)) return 'Computer Science';
  if (/design|art|ux/.test(lower)) return 'Design';
  return 'General';
}

export function detectMoodFromText(text: string): MoodType | null {
  const lower = text.toLowerCase();
  if (/\b(radiant|joyful|amazing|wonderful|ecstatic|thrilled|excited|grateful|bright|sunshine|proud|happy|awesome|loved)\b/.test(lower)) {
    return 'radiant';
  }
  if (/\b(calm|peaceful|cozy|relaxed|serene|gentle|quiet|tea|breathe|grounded|content)\b/.test(lower)) {
    return 'calm';
  }
  if (/\b(tired|exhausted|sleepy|drained|burnout|fatigued|nap|heavy)\b/.test(lower)) {
    return 'tired';
  }
  if (/\b(low|sad|anxious|stressed|overwhelmed|lonely|worried|hard day|rough)\b/.test(lower)) {
    return 'low';
  }
  if (/\b(steady|okay|fine|productive|focused|neutral|solid|normal)\b/.test(lower)) {
    return 'steady';
  }
  return null;
}

const NAV_TARGETS: Array<{ re: RegExp; page: PageId; label: string }> = [
  { re: /^(?:open\s+|go to\s+)?(?:tasks?|calendar|events?|schedule)$/i, page: 'calendar', label: 'Open Calendar & Tasks' },
  { re: /^(?:open\s+|go to\s+)?(?:money|budget|income|expenses?|bills?|wallet|finance|savings?)$/i, page: 'money', label: 'Open Money & Budget' },
  { re: /^(?:open\s+|go to\s+)?(?:health|habits?|gym|sleep|steps|wellness|workout)$/i, page: 'health', label: 'Open Health & Habits' },
  { re: /^(?:open\s+|go to\s+)?(?:goals?|plans?|vision|trips?|roadmap)$/i, page: 'plans', label: 'Open Goals & Plans' },
  { re: /^(?:open\s+|go to\s+)?(?:study|garden|study garden|timer|focus|streak|forest)$/i, page: 'study', label: 'Open Study Garden' },
  { re: /^(?:open\s+|go to\s+)?(?:archive|shelf|archive shelf|pdfs?|notes? archive)$/i, page: 'archive', label: 'Open Archive Shelf' },
  { re: /^(?:open\s+|go to\s+)?(?:helper|study helper|exams?|assignments?|tutor)$/i, page: 'helper', label: 'Open Study Helper' },
  { re: /^(?:open\s+|go to\s+)?(?:library|books?|reading|languages?)$/i, page: 'library', label: 'Open Library' },
  { re: /^(?:open\s+|go to\s+)?(?:journal|diary|future|entries|reflections?)$/i, page: 'journal', label: 'Open Journal' },
  { re: /^(?:open\s+|go to\s+)?(?:family|chores?|shopping|groceries|home)$/i, page: 'family', label: 'Open Family' },
  { re: /^(?:open\s+|go to\s+)?(?:year|year dots|dots|pixels)$/i, page: 'year', label: 'Open Year Dots' },
  { re: /^(?:open\s+|go to\s+)?(?:dashboard|today|home|overview)$/i, page: 'today', label: 'Open Today Dashboard' },
];

export function parseQuickAdd(raw: string, fallbackHour?: number): QuickAddResult | null {
  const input = raw.trim();
  if (!input) return null;
  const lower = input.toLowerCase();

  // Direct section navigation shortcut: "money", "task", "goals", "open study", etc.
  for (const nav of NAV_TARGETS) {
    if (nav.re.test(lower)) {
      return { kind: 'navigate', page: nav.page, label: nav.label };
    }
  }

  // Water shortcut: "water", "2 water", "3 cups water", "add 2 glasses of water", "water 2"
  const waterCountBefore = lower.match(/^(?:add\s+|log\s+|drink\s+|drank\s+)?(\d{1,2})\s*(?:glasses?|cups?|bottles?)?\s*(?:of\s+)?water$/i);
  const waterCountAfter = lower.match(/^(?:\+?water|hydrate)\s*\+?(\d{1,2})$/i);
  if (waterCountBefore || waterCountAfter) {
    const rawCount = parseInt((waterCountBefore?.[1] || waterCountAfter?.[1] || '1'), 10);
    const count = Math.max(1, Math.min(20, Number.isFinite(rawCount) ? rawCount : 1));
    return {
      kind: 'water',
      count,
      label: `+${count} glass${count === 1 ? '' : 'es'} of water`,
    };
  }
  if (/^(water|\+water|drink water|drank water|hydrate)$/i.test(lower)) {
    return { kind: 'water', count: 1, label: '+1 glass of water' };
  }

  // Study hours shortcut: "study 1.5h" / "studied 2 hours" / "+1h study"
  const studyMatch = input.match(/\b(?:study|studied|focus)\b.*?(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins)\b/i)
    || input.match(/^\+?(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours)\s*(?:study|focus)\b/i);
  if (studyMatch) {
    const val = parseFloat(studyMatch[1]);
    const unit = studyMatch[2].toLowerCase();
    const hours = unit.startsWith('m') ? Math.round((val / 60) * 2) / 2 : val;
    if (Number.isFinite(hours) && hours > 0) {
      const clamped = Math.max(0.5, Math.min(12, hours));
      return {
        kind: 'study',
        hours: clamped,
        label: `Grow Study Tree +${clamped}h`,
      };
    }
  }

  // Mood shortcut: "feeling calm", "mood: radiant", "i feel happy"
  if (/^(mood[:\s]+|feeling\s+|i feel\s+)/i.test(lower)) {
    const detected = detectMoodFromText(lower);
    if (detected) {
      return {
        kind: 'mood',
        mood: detected,
        label: `Set today's mood to ${detected}`,
      };
    }
  }

  // Savings jar shortcut: "save $20 skipped coffee"
  if (/^save\s+/i.test(lower)) {
    const moneyMatch = input.match(MONEY_RE);
    if (moneyMatch) {
      const amount = parseFloat(moneyMatch[1]);
      if (Number.isFinite(amount) && amount > 0) {
        const labelText = input.replace(/^save\s+/i, '').replace(MONEY_RE, '').trim() || 'Savings jar deposit';
        return {
          kind: 'savings',
          labelText,
          amount,
          label: `Drop $${amount.toFixed(2)} into Savings Jar`,
        };
      }
    }
  }

  // Study Helper assignment/exam shortcut: "exam friday biology" or "assignment calc tomorrow"
  if (/^(exam|assignment|quiz|homework|hw|deadline)[:\s]+/i.test(lower)) {
    const dueDate = inferDueDate(input);
    const cleaned = input
      .replace(/^(exam|assignment|quiz|homework|hw|deadline)[:\s]+/i, '')
      .replace(/\b(today|tomorrow|sunday|monday|tuesday|wednesday|thursday|friday|saturday|in\s+\d{1,2}\s*d(?:ays?)?)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    const title = cleaned || input;
    const subject = inferSubject(input);
    return {
      kind: 'assignment',
      title,
      subject,
      dueDate,
      label: `Add "${title}" to Study Helper (due ${dueDate.slice(5)})`,
    };
  }

  // Journal note shortcut
  if (/^(note|journal|reflect):/i.test(lower)) {
    const body = input.replace(/^(note|journal|reflect):\s*/i, '').trim();
    if (!body) return null;
    const title = body.length > 38 ? `${body.slice(0, 38)}…` : body;
    return { kind: 'journal', title, body, label: 'Save to Journal' };
  }

  // Book shortcut (automatically searches real cover in PlannerContext!)
  if (/^read\s+/i.test(lower) && !TIME_RE.test(input)) {
    const rest = input.replace(/^read\s+/i, '').trim();
    const parts = rest.split(/\s+by\s+/i);
    const title = parts[0].trim();
    const author = (parts[1] || '').trim();
    if (!title) return null;
    return {
      kind: 'book',
      title,
      author,
      label: `Find "${title}" & cover for Library`,
    };
  }

  // Shopping shortcut
  if (/^(buy|shop|grocery|groceries|pick up)\s+/i.test(lower)) {
    const title = input.replace(/^(buy|shop|grocery|groceries|pick up)\s+/i, '').trim();
    if (!title) return null;
    return { kind: 'shopping', title, label: `Add "${title}" to Shopping` };
  }

  // Chore shortcut
  if (/^chore[:\s]+/i.test(lower)) {
    const title = input.replace(/^chore[:\s]+/i, '').trim();
    if (!title) return null;
    return { kind: 'chore', title, label: `Add chore "${title}"` };
  }

  // Money transaction shortcut
  const moneyMatch = input.match(MONEY_RE);
  if (moneyMatch) {
    const amount = parseFloat(moneyMatch[1]);
    if (Number.isFinite(amount) && amount > 0) {
      const txType: 'income' | 'expense' = /\b(income|salary|paid|freelance|earned|refund|bonus)\b/i.test(input)
        ? 'income'
        : 'expense';
      const cleaned = input.replace(MONEY_RE, '').replace(/\b(income|expense|spent)\b/gi, '').replace(/\s+/g, ' ').trim();
      const title = cleaned || (txType === 'income' ? 'Income' : 'Expense');
      const category = inferExpenseCategory(title);
      return {
        kind: 'transaction',
        title,
        amount,
        txType,
        category,
        label: `Log ${txType} $${amount.toFixed(2)}`,
      };
    }
  }

  // Task with natural time parsing (defaults to real current time)
  const now = new Date();
  const realHour = now.getHours() + now.getMinutes() / 60;
  const baseHour = fallbackHour !== undefined ? fallbackHour : realHour;
  let hour = Math.max(0, Math.min(23.75, Math.round(baseHour * 4) / 4));
  let cleanedTitle = input;

  const t12 = input.match(TIME_RE);
  const t24 = input.match(HOUR_24_RE);
  if (t12) {
    let h = parseInt(t12[1], 10);
    const m = t12[2] ? parseInt(t12[2], 10) : 0;
    const ampm = t12[3].toLowerCase();
    if (ampm === 'pm' && h < 12) h += 12;
    if (ampm === 'am' && h === 12) h = 0;
    hour = Math.min(23.75, h + m / 60);
    cleanedTitle = input.replace(TIME_RE, '').replace(/\bat\b\s*$/i, '').replace(/\s+/g, ' ').trim();
  } else if (t24) {
    const h = parseInt(t24[1], 10);
    const m = parseInt(t24[2], 10);
    hour = Math.min(23.75, h + m / 60);
    cleanedTitle = input.replace(HOUR_24_RE, '').replace(/\bat\b\s*$/i, '').replace(/\s+/g, ' ').trim();
  }

  const priority: PriorityType = /!|urgent|important|asap/i.test(input)
    ? 'high'
    : /later|someday|optional/i.test(input)
      ? 'low'
      : 'medium';

  cleanedTitle = cleanedTitle.replace(/^!+|!+$/g, '').trim() || input;
  const category = inferCategory(cleanedTitle);
  const hLabel = `${Math.floor(hour) % 12 || 12}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;

  return {
    kind: 'task',
    title: cleanedTitle,
    hour,
    priority,
    category,
    label: `Schedule "${cleanedTitle}" at ${hLabel}`,
  };
}
