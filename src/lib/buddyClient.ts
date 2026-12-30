import { EventCategory, MoodType, PageId, PlannerData } from '../types/planner';
import { playChime } from './sound';
import { loadUserPrefs } from './preferences';

export interface BuddyAction {
  type: string;
  args: Record<string, unknown>;
}

export interface BuddyApiResult {
  reply: string;
  actions: BuddyAction[];
  error?: string;
}

export interface BuddyExecutors {
  data: PlannerData;
  todayKey: string;
  getHealthLog: (dateKey: string) => { waterGlasses: number; sleepHours: number; movementMinutes: number; mood: MoodType };
  incrementWater: (dateKey?: string, delta?: number) => void;
  addTask: (t: {
    title: string;
    date: string;
    hour: number;
    duration: number;
    priority: 'low' | 'medium' | 'high';
    category: string;
    completed: boolean;
    notes: string;
  }) => void;
  addTransaction: (tx: {
    title: string;
    amount: number;
    type: 'income' | 'expense';
    category: string;
    date: string;
  }) => void;
  updateHealthLog: (dateKey: string, patch: Partial<{ mood: MoodType }>) => void;
  setYearMood: (dateKey: string, mood: MoodType | null) => void;
  updateBook: (id: string, patch: Partial<{ pagesRead: number; status: 'reading' | 'to_read' | 'finished' }>) => void;
  adjustStudyHours: (dateKey: string, delta: number) => void;
  addSavingsEntry: (e: { label: string; amount: number; date: string }) => void;
  addJournalEntry: (j: { title: string; date: string; mood: MoodType; prompt: string; body: string; tags: string[] }) => void;
  addFamilyTask: (f: { title: string; kind: 'chore' | 'shopping'; assigneeId: string; completed: boolean; dueDate: string }) => void;
  addAssignment: (a: { title: string; subject: string; dueDate: string; done: boolean }) => void;
  addEvent?: (ev: { title: string; date: string; startHour: number; durationHours: number; location: string; category: EventCategory; notes: string }) => void;
  toggleHabitDate: (id: string, dateKey: string) => void;
  setActivePage: (page: PageId) => void;
  showToast: (text: string) => void;
}

export function buildBuddyContext(exec: BuddyExecutors) {
  const health = exec.getHealthLog(exec.todayKey);
  const openTasks = exec.data.tasks.filter((t) => t.date === exec.todayKey && !t.completed).slice(0, 6);
  const activeBook = exec.data.books.find((b) => b.status === 'reading') || exec.data.books[0];
  const openAssignments = exec.data.assignments.filter((a) => !a.done).slice(0, 5);
  return {
    name: exec.data.settings.displayName || 'friend',
    today: exec.todayKey,
    water: `${health.waterGlasses}/${exec.data.settings.waterGoal} glasses`,
    mood: health.mood,
    studyHoursToday: exec.data.studyByDate[exec.todayKey] || 0,
    habits: exec.data.habits.map((h) => ({
      title: h.title,
      doneToday: h.completedDates.includes(exec.todayKey),
    })),
    openTasks: openTasks.map((t) => t.title),
    activeBook: activeBook ? `${activeBook.title} (${activeBook.pagesRead}/${activeBook.totalPages}p)` : 'none',
    openAssignments: openAssignments.map((a) => `${a.title} (${a.subject}${a.dueDate ? ', due ' + a.dueDate : ''})`),
    upcomingEvents: exec.data.events
      .filter((e) => e.date >= exec.todayKey)
      .slice(0, 12)
      .map((e) => `${e.date} ${e.startHour}:00-${e.startHour + e.durationHours}:00 "${e.title}"`),
    monthlyBudget: exec.data.settings.monthlyBudget,
    recentNotes: exec.data.archiveNotes.slice(0, 3).map((n) => `${n.title} [${n.subject}]`),
  };
}

export function executeBuddyActions(actions: BuddyAction[], exec: BuddyExecutors): string[] {
  const doneLabels: string[] = [];
  actions.forEach((act) => {
    const a = act.args || {};
    switch (act.type) {
      case 'addWater': {
        const glasses = Math.max(1, Math.min(12, Math.round(Number(a.glasses) || 1)));
        exec.incrementWater(exec.todayKey, glasses);
        playChime('splash', exec.data.settings.soundEnabled);
        doneLabels.push(`+${glasses} glass${glasses === 1 ? '' : 'es'} water`);
        break;
      }
      case 'addTask': {
        const title = String(a.title || '').trim();
        if (!title) break;
        const hour = typeof a.hour === 'number' ? a.hour : 14;
        const priority = (['low', 'medium', 'high'].includes(String(a.priority)) ? a.priority : 'medium') as
          | 'low'
          | 'medium'
          | 'high';
        exec.addTask({
          title,
          date: exec.todayKey,
          hour,
          duration: 1,
          priority,
          category: 'personal',
          completed: false,
          notes: 'Added by Grolan Buddy',
        });
        doneLabels.push(`Task: ${title}`);
        break;
      }
      case 'logExpense': {
        const title = String(a.title || '').trim();
        const amount = Number(a.amount);
        if (!title || !amount || amount <= 0) break;
        exec.addTransaction({
          title,
          amount,
          type: 'expense',
          category: String(a.category || 'Food'),
          date: exec.todayKey,
        });
        doneLabels.push(`Logged $${amount.toFixed(2)} (${title})`);
        break;
      }
      case 'setMood': {
        const mood = String(a.mood || 'calm') as MoodType;
        exec.updateHealthLog(exec.todayKey, { mood });
        exec.setYearMood(exec.todayKey, mood);
        const label =
          mood === 'low' ? 'Rough' : mood === 'tired' ? 'Low' : mood === 'steady' ? 'Okay' : mood === 'calm' ? 'Good' : 'Great';
        doneLabels.push(`Mood: ${label}`);
        break;
      }
      case 'logReadingPages': {
        const pages = Math.max(1, Math.min(300, Math.round(Number(a.pages) || 10)));
        const activeBook = exec.data.books.find((b) => b.status === 'reading') || exec.data.books[0];
        if (activeBook) {
          const next = Math.min(activeBook.totalPages, activeBook.pagesRead + pages);
          exec.updateBook(activeBook.id, {
            pagesRead: next,
            status: next >= activeBook.totalPages ? 'finished' : 'reading',
          });
          doneLabels.push(`+${pages} pages in ${activeBook.title}`);
        }
        break;
      }
      case 'logStudyHours': {
        const hours = Math.max(0.25, Math.min(10, Number(a.hours) || 1));
        exec.adjustStudyHours(exec.todayKey, hours);
        doneLabels.push(`+${hours}h study`);
        break;
      }
      case 'addSavings': {
        const amount = Number(a.amount);
        if (!amount || amount <= 0) break;
        const label = String(a.label || 'Savings');
        exec.addSavingsEntry({ label, amount, date: exec.todayKey });
        playChime('coin', exec.data.settings.soundEnabled);
        doneLabels.push(`Saved $${amount}`);
        break;
      }
      case 'addJournalEntry': {
        const body = String(a.body || '').trim();
        if (!body) break;
        exec.addJournalEntry({
          title: String(a.title || 'Buddy note'),
          date: exec.todayKey,
          mood: (String(a.mood || 'calm') as MoodType),
          prompt: 'Logged with Grolan Buddy',
          body,
          tags: ['buddy'],
        });
        doneLabels.push('Saved journal entry');
        break;
      }
      case 'addGroceryItem': {
        const title = String(a.title || '').trim();
        if (!title) break;
        exec.addFamilyTask({
          title,
          kind: 'shopping',
          assigneeId: exec.data.familyMembers[0]?.id || '',
          completed: false,
          dueDate: exec.todayKey,
        });
        doneLabels.push(`Grocery: ${title}`);
        break;
      }
      case 'addAssignment': {
        const title = String(a.title || '').trim();
        if (!title) break;
        exec.addAssignment({
          title,
          subject: String(a.subject || 'General'),
          dueDate: String(a.dueDate || ''),
          done: false,
        });
        doneLabels.push(`Quest: ${title}`);
        break;
      }
      case 'toggleHabit': {
        const kw = String(a.title || '').trim().toLowerCase();
        if (!kw) break;
        const hit = exec.data.habits.find((h) => h.title.toLowerCase().includes(kw));
        if (hit && !hit.completedDates.includes(exec.todayKey)) {
          exec.toggleHabitDate(hit.id, exec.todayKey);
          doneLabels.push(`Habit done: ${hit.title}`);
        }
        break;
      }
      case 'scheduleStudyBlock': {
        const title = String(a.title || '').trim();
        if (!title) break;
        const date = /^\d{4}-\d{2}-\d{2}$/.test(String(a.date || '')) ? String(a.date) : exec.todayKey;
        const startHour = typeof a.startHour === 'number' ? a.startHour : 16;
        const durationHours = typeof a.durationHours === 'number' ? a.durationHours : 1;
        const endHour = startHour + durationHours;
        const conflict = exec.data.events.find(
          (ev) => ev.date === date && startHour < ev.startHour + ev.durationHours && endHour > ev.startHour
        );
        if (conflict) {
          doneLabels.push(`Conflict with "${conflict.title}" (${conflict.startHour}:00) — check Calendar`);
          exec.showToast(`Heads up! "${title}" overlaps with "${conflict.title}" at ${conflict.startHour}:00`);
        } else if (exec.addEvent) {
          exec.addEvent({
            title,
            date,
            startHour,
            durationHours,
            location: '',
            category: 'work',
            notes: 'Scheduled by Grolan AI',
          });
          doneLabels.push(`Scheduled "${title}" on ${date} at ${startHour}:00`);
        } else {
          exec.addTask({
            title,
            date,
            hour: startHour,
            duration: durationHours,
            priority: 'high',
            category: 'study',
            completed: false,
            notes: 'Scheduled by Grolan AI',
          });
          doneLabels.push(`Added study block "${title}" at ${startHour}:00`);
        }
        break;
      }
      case 'navigateTo': {
        const page = String(a.page || '') as PageId;
        if (page) {
          exec.setActivePage(page);
          doneLabels.push(`Opened ${page}`);
        }
        break;
      }
    }
  });
  if (doneLabels.length > 0) {
    exec.showToast(doneLabels.join(' · '));
  }
  return doneLabels;
}

export async function askBuddyApi(payload: {
  message: string;
  history: { role: 'user' | 'model'; text: string }[];
  context: Record<string, unknown>;
  persona: 'buddy' | 'tutor';
  tutorName?: string;
  tutorTone?: string;
}): Promise<BuddyApiResult> {
  const prefs = loadUserPrefs();
  const buildLocalReply = (): BuddyApiResult => {
    const q = payload.message.toLowerCase();
    const openA = Array.isArray(payload.context.openAssignments) ? payload.context.openAssignments as string[] : [];
    const openT = Array.isArray(payload.context.openTasks) ? payload.context.openTasks as string[] : [];
    if (q.includes('water')) {
      const m = q.match(/(\d+)/);
      const count = m ? Math.min(12, Math.max(1, parseInt(m[1], 10))) : 1;
      return {
        reply: `Logged offline! Adding ${count} glass${count === 1 ? '' : 'es'} of water for you.`,
        actions: [{ type: 'addWater', args: { glasses: count } }],
      };
    }
    if (q.includes('study first') || q.includes('priority') || q.includes('deadline')) {
      if (openA.length > 0) {
        return {
          reply: `Based on your local assignments, start with: ${openA[0]}. Break it into a 25-minute focus session in Study Garden!`,
          actions: [],
        };
      }
      if (openT.length > 0) {
        return {
          reply: `You have no urgent assignments logged. Start with your next task: "${openT[0]}".`,
          actions: [],
        };
      }
      return {
        reply: 'Your list is clear right now! Add an assignment or open Study Garden for a focused session.',
        actions: [],
      };
    }
    if (q.includes('quiz')) {
      return {
        reply: 'Offline Quiz Tip: Use the local Flashcard & Quiz Studio in Study Helper — pick any subject or assignment to test yourself and earn XP even without internet.',
        actions: [],
      };
    }
    if (q.includes('weekly') || q.includes('review')) {
      return {
        reply: `Local Snapshot: Water is ${payload.context.water || '0'}, study today is ${payload.context.studyHoursToday || 0}h, and you have ${openT.length} open task(s) and ${openA.length} open assignment(s).`,
        actions: [],
      };
    }
    return {
      reply: `I'm running in offline local helper mode right now. Your timers, logging, flashcards, quizzes, and planner all work normally! Try asking "What should I study first?", "Weekly review", or "Add 2 cups water".`,
      actions: [],
    };
  };

  if (prefs.offlineModeOnly || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return buildLocalReply();
  }
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 18000);
  try {
    const res = await fetch('/api/buddy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = (await res.json().catch(() => ({}))) as Partial<BuddyApiResult>;
    if (!res.ok) {
      return buildLocalReply();
    }
    return {
      reply: String(data.reply || ''),
      actions: Array.isArray(data.actions) ? data.actions : [],
    };
  } catch {
    return buildLocalReply();
  } finally {
    window.clearTimeout(timer);
  }
}

export function speakText(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const clean = text.replace(/[*_`#]/g, '').trim();
    if (!clean) return;
    const utter = new SpeechSynthesisUtterance(clean);
    utter.rate = 1.02;
    utter.pitch = 1.08;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech synthesis issues
  }
}

export function stopSpeaking(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}
