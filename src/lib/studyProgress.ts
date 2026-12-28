export interface StudyBadge {
  id: string;
  title: string;
  desc: string;
  color: string;
  unlocked: boolean;
}

export interface StudyProgressState {
  xp: number;
  streakDays: number;
  restPasses: number;
  lastStudyDate: string;
  lastCheckedDate: string;
  streakMilestoneAwarded: number;
  pendingMissedPrompt: boolean;
  comebackMessage: string | null;
  sessionsCompleted: number;
  assignmentsCompleted: number;
  archiveNotesSaved: number;
}

const STORAGE_KEY = 'grolan_study_progress_v1';

export const LEVEL_TITLES = [
  'Sprout Learner',
  'Page Seeker',
  'Notebook Explorer',
  'Focus Builder',
  'Deep Scholar',
  'Knowledge Weaver',
  'Dean of Calm',
  'Grand Archivist',
];

export function getLevelInfo(xp: number) {
  const safeXp = Math.max(0, xp);
  const level = Math.floor(safeXp / 150) + 1;
  const xpIntoLevel = safeXp % 150;
  const xpForNext = 150;
  const title = LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, level - 1)];
  return { level, xpIntoLevel, xpForNext, title, pct: Math.round((xpIntoLevel / xpForNext) * 100) };
}

export function computeBadges(state: StudyProgressState): StudyBadge[] {
  return [
    { id: 'first-xp', title: 'First Spark', desc: 'Earn your first 20 XP', color: '#f59e0b', unlocked: state.xp >= 20 },
    { id: 'timer-1', title: 'Deep Focus', desc: 'Finish a study timer', color: '#8b5cf6', unlocked: state.sessionsCompleted >= 1 },
    { id: 'timer-5', title: 'Flow Master', desc: 'Finish 5 study sessions', color: '#6366f1', unlocked: state.sessionsCompleted >= 5 },
    { id: 'streak-3', title: '3-Day Habit', desc: 'Study 3 days in a row', color: '#10b981', unlocked: state.streakDays >= 3 },
    { id: 'streak-7', title: 'Rest Pass Earner', desc: 'Hit a 7-day study streak', color: '#ec4899', unlocked: state.streakDays >= 7 || state.restPasses >= 1 },
    { id: 'xp-300', title: 'Rising Scholar', desc: 'Reach 300 total XP', color: '#0ea5e9', unlocked: state.xp >= 300 },
    { id: 'xp-600', title: 'Golden Mind', desc: 'Reach 600 total XP', color: '#eab308', unlocked: state.xp >= 600 },
    { id: 'notes-3', title: 'Curator', desc: 'Save 3 archive notes', color: '#14b8a6', unlocked: state.archiveNotesSaved >= 3 },
    { id: 'tasks-3', title: 'Quest Crusher', desc: 'Finish 3 deadlines', color: '#f97316', unlocked: state.assignmentsCompleted >= 3 },
    { id: 'pass-hold', title: 'Balanced Life', desc: 'Hold a Rest Pass token', color: '#a855f7', unlocked: state.restPasses >= 1 },
  ];
}

function diffDays(older: string, newer: string): number {
  const [y1, m1, d1] = older.split('-').map(Number);
  const [y2, m2, d2] = newer.split('-').map(Number);
  const t1 = new Date(y1, m1 - 1, d1).getTime();
  const t2 = new Date(y2, m2 - 1, d2).getTime();
  return Math.round((t2 - t1) / 86400000);
}

export function loadStudyProgress(todayKey: string): StudyProgressState {
  const fallback: StudyProgressState = {
    xp: 220,
    streakDays: 6,
    restPasses: 1,
    lastStudyDate: todayKey,
    lastCheckedDate: todayKey,
    streakMilestoneAwarded: 0,
    pendingMissedPrompt: false,
    comebackMessage: null,
    sessionsCompleted: 2,
    assignmentsCompleted: 1,
    archiveNotesSaved: 1,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveStudyProgress(fallback);
      return fallback;
    }
    const parsed: StudyProgressState = { ...fallback, ...JSON.parse(raw) };
    // Check if the user missed a day since last login
    if (parsed.lastCheckedDate && parsed.lastCheckedDate !== todayKey) {
      const gap = diffDays(parsed.lastStudyDate || todayKey, todayKey);
      parsed.lastCheckedDate = todayKey;
      if (gap >= 2) {
        if (parsed.restPasses > 0) {
          parsed.pendingMissedPrompt = true;
        } else {
          // Lighthearted comeback quest penalty when no rest pass is left
          parsed.xp = Math.max(0, parsed.xp - 25);
          parsed.streakDays = 0;
          parsed.streakMilestoneAwarded = 0;
          parsed.comebackMessage = 'Missed a day with no Rest Pass (-25 XP). Complete a quick 15m comeback session to earn it back!';
        }
      }
      saveStudyProgress(parsed);
    }
    return parsed;
  } catch {
    return fallback;
  }
}

export function saveStudyProgress(state: StudyProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function awardStudyXp(
  amount: number,
  kind: 'study' | 'session' | 'assignment' | 'notes',
  todayKey: string
): { state: StudyProgressState; earnedPass: boolean } {
  const current = loadStudyProgress(todayKey);
  const gap = current.lastStudyDate ? diffDays(current.lastStudyDate, todayKey) : 0;
  let nextStreak = current.streakDays;
  if (gap === 1) nextStreak += 1;
  else if (gap >= 2 && !current.pendingMissedPrompt) nextStreak = 1;
  else if (nextStreak === 0) nextStreak = 1;

  const nextMilestone = Math.floor(nextStreak / 7);
  const earnedPass = nextMilestone > current.streakMilestoneAwarded;

  const next: StudyProgressState = {
    ...current,
    xp: current.xp + amount,
    streakDays: nextStreak,
    restPasses: current.restPasses + (earnedPass ? 1 : 0),
    streakMilestoneAwarded: Math.max(current.streakMilestoneAwarded, nextMilestone),
    lastStudyDate: todayKey,
    lastCheckedDate: todayKey,
    comebackMessage: null,
    sessionsCompleted: current.sessionsCompleted + (kind === 'session' ? 1 : 0),
    assignmentsCompleted: current.assignmentsCompleted + (kind === 'assignment' ? 1 : 0),
    archiveNotesSaved: current.archiveNotesSaved + (kind === 'notes' ? 1 : 0),
  };
  saveStudyProgress(next);
  return { state: next, earnedPass };
}

export function useRestPass(todayKey: string): StudyProgressState {
  const current = loadStudyProgress(todayKey);
  if (current.restPasses <= 0) return current;
  const next: StudyProgressState = {
    ...current,
    restPasses: current.restPasses - 1,
    lastStudyDate: todayKey,
    lastCheckedDate: todayKey,
    pendingMissedPrompt: false,
    comebackMessage: null,
  };
  saveStudyProgress(next);
  return next;
}

export function skipRestPass(todayKey: string): StudyProgressState {
  const current = loadStudyProgress(todayKey);
  const next: StudyProgressState = {
    ...current,
    xp: Math.max(0, current.xp - 25),
    streakDays: 0,
    streakMilestoneAwarded: 0,
    lastCheckedDate: todayKey,
    pendingMissedPrompt: false,
    comebackMessage: 'Rest Pass saved! (-25 XP comeback quest). Finish a quick session to bounce right back!',
  };
  saveStudyProgress(next);
  return next;
}
