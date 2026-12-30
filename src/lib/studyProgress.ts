import {
  BADGE_CATALOG,
  BadgeCategory,
  BadgeMascot,
  BadgeTier,
  getLevelFromXp,
  LEVEL_REWARDS,
  LEVEL_TITLES_50,
} from './studyBadges';

export interface StudyBadge {
  id: string;
  title: string;
  desc: string;
  color: string;
  category: BadgeCategory;
  tier: BadgeTier;
  mascot: BadgeMascot;
  unlocked: boolean;
}

export interface PassHistoryEntry {
  id: string;
  date: string;
  kind: 'earned' | 'used' | 'auto_used' | 'reset';
  note: string;
  balanceAfter: number;
}

export interface StudyProgressState {
  xp: number;
  streakDays: number;
  longestStreak: number;
  restPasses: number;
  lastStudyDate: string;
  lastCheckedDate: string;
  processedDates: string[];
  streakMilestoneAwarded: number;
  pendingMissedPrompt: boolean;
  comebackMessage: string | null;
  sessionsCompleted: number;
  assignmentsCompleted: number;
  archiveNotesSaved: number;
  passHistory: PassHistoryEntry[];
  claimedLevelRewards: number[];
  xpMultiplier: number; // 1.0 base + unlocked level bonuses
  earnChallengeDate: string; // tracks daily earn-pass challenge claim
}

const STORAGE_KEY = 'grolan_study_progress_v2';
export const LEVEL_TITLES = LEVEL_TITLES_50;
export const MISSED_DAY_XP_PENALTY = 50;

export function getLevelInfo(xp: number) {
  return getLevelFromXp(xp);
}

export function computeBadges(
  state: StudyProgressState,
  extra?: { totalStudyHours?: number; activeDaysCount?: number }
): StudyBadge[] {
  const levelInfo = getLevelFromXp(state.xp);
  const passesUsedTotal = state.passHistory.filter((h) => h.kind === 'used' || h.kind === 'auto_used').length;
  const passesEarnedTotal = state.passHistory.filter((h) => h.kind === 'earned').length;
  const metrics = {
    xp: state.xp,
    level: levelInfo.level,
    streakDays: state.streakDays,
    longestStreak: state.longestStreak,
    totalStudyHours: extra?.totalStudyHours || 0,
    sessionsCompleted: state.sessionsCompleted,
    assignmentsCompleted: state.assignmentsCompleted,
    archiveNotesSaved: state.archiveNotesSaved,
    restPasses: state.restPasses,
    passesUsedTotal,
    passesEarnedTotal,
    activeDaysCount: extra?.activeDaysCount || Math.max(state.streakDays, state.longestStreak),
    claimedRewardsCount: state.claimedLevelRewards?.length || 0,
  };
  return BADGE_CATALOG.map((b) => ({
    id: b.id,
    title: b.title,
    desc: b.desc,
    color: b.color,
    category: b.category,
    tier: b.tier,
    mascot: b.mascot,
    unlocked: b.check(metrics),
  }));
}

function diffDays(older: string, newer: string): number {
  const [y1, m1, d1] = older.split('-').map(Number);
  const [y2, m2, d2] = newer.split('-').map(Number);
  const t1 = new Date(y1, m1 - 1, d1).getTime();
  const t2 = new Date(y2, m2 - 1, d2).getTime();
  return Math.round((t2 - t1) / 86400000);
}

export function createEmptyStudyProgress(todayKey: string): StudyProgressState {
  return {
    xp: 0,
    streakDays: 0,
    longestStreak: 0,
    restPasses: 0,
    lastStudyDate: '',
    lastCheckedDate: todayKey,
    processedDates: [],
    streakMilestoneAwarded: 0,
    pendingMissedPrompt: false,
    comebackMessage: null,
    sessionsCompleted: 0,
    assignmentsCompleted: 0,
    archiveNotesSaved: 0,
    passHistory: [],
    claimedLevelRewards: [],
    xpMultiplier: 1,
    earnChallengeDate: '',
  };
}

export function loadStudyProgress(todayKey: string): StudyProgressState {
  const fallback = createEmptyStudyProgress(todayKey);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveStudyProgress(fallback);
      return fallback;
    }
    const rawObj = JSON.parse(raw);
    const parsed: StudyProgressState = {
      ...fallback,
      ...rawObj,
      passHistory: Array.isArray(rawObj?.passHistory) ? rawObj.passHistory : [],
      processedDates: Array.isArray(rawObj?.processedDates) ? rawObj.processedDates : [],
      claimedLevelRewards: Array.isArray(rawObj?.claimedLevelRewards) ? rawObj.claimedLevelRewards : [],
      xpMultiplier: typeof rawObj?.xpMultiplier === 'number' && rawObj.xpMultiplier >= 1 ? rawObj.xpMultiplier : 1,
      earnChallengeDate: typeof rawObj?.earnChallengeDate === 'string' ? rawObj.earnChallengeDate : '',
      pendingMissedPrompt: false,
    };

    // Automatic missed-day Rest Pass consumption & penalty when opening the app on a new day
    if (
      parsed.lastStudyDate &&
      parsed.lastCheckedDate &&
      parsed.lastCheckedDate !== todayKey &&
      !parsed.processedDates.includes(todayKey)
    ) {
      const gap = diffDays(parsed.lastStudyDate, todayKey);
      parsed.lastCheckedDate = todayKey;
      parsed.processedDates = [...parsed.processedDates.slice(-60), todayKey];

      if (gap >= 2) {
        const missedDays = gap - 1;
        const passesToConsume = Math.min(parsed.restPasses, missedDays);
        const uncoveredDays = missedDays - passesToConsume;
        const entries: PassHistoryEntry[] = [];

        if (passesToConsume > 0) {
          parsed.restPasses = Math.max(0, parsed.restPasses - passesToConsume);
          // Protect streak up to the last covered missed day
          entries.push({
            id: `ph-auto-${Date.now()}`,
            date: todayKey,
            kind: 'auto_used',
            note: `Auto-used ${passesToConsume} Rest Pass${passesToConsume === 1 ? '' : 'es'} for ${missedDays} missed day${missedDays === 1 ? '' : 's'}`,
            balanceAfter: parsed.restPasses,
          });
        }

        if (uncoveredDays > 0) {
          const penaltyXp = Math.min(parsed.xp, uncoveredDays * MISSED_DAY_XP_PENALTY);
          parsed.xp = Math.max(0, parsed.xp - penaltyXp);
          parsed.streakDays = 0;
          parsed.streakMilestoneAwarded = 0;
          entries.unshift({
            id: `ph-pen-${Date.now() + 1}`,
            date: todayKey,
            kind: 'reset',
            note: `Penalty: -${penaltyXp} XP & streak reset (${uncoveredDays} uncovered missed day${uncoveredDays === 1 ? '' : 's'})`,
            balanceAfter: parsed.restPasses,
          });
          parsed.comebackMessage =
            passesToConsume > 0
              ? `Auto-used ${passesToConsume} Rest Pass${passesToConsume === 1 ? '' : 'es'}, then ran out: -${penaltyXp} XP & streak reset for ${uncoveredDays} missed day${uncoveredDays === 1 ? '' : 's'}.`
              : `Missed ${uncoveredDays} day${uncoveredDays === 1 ? '' : 's'} with no Rest Pass! Penalty applied: -${penaltyXp} XP & streak reset.`;
        } else if (passesToConsume > 0) {
          parsed.lastStudyDate = todayKey;
          parsed.comebackMessage = `Auto-used ${passesToConsume} Rest Pass${passesToConsume === 1 ? '' : 'es'} to protect your ${parsed.streakDays}-day streak while you were away!`;
        }

        if (entries.length > 0) {
          parsed.passHistory = [...entries, ...parsed.passHistory].slice(0, 60);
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
  kind: 'study' | 'session' | 'assignment' | 'notes' | 'exam' | 'mcq' | 'flashcards' | 'quiz' | 'matching' | 'explanation' | 'written',
  todayKey: string
): { state: StudyProgressState; earnedPass: boolean; gainedXp: number } {
  const current = loadStudyProgress(todayKey);
  const gap = current.lastStudyDate ? diffDays(current.lastStudyDate, todayKey) : 99;
  let nextStreak = current.streakDays;
  if (!current.lastStudyDate) nextStreak = 1;
  else if (gap === 0) nextStreak = Math.max(1, nextStreak);
  else if (gap === 1) nextStreak += 1;
  else if (gap >= 2) nextStreak = 1;

  const mult = Math.max(1, current.xpMultiplier || 1);
  const gainedXp = Math.max(1, Math.round(amount * mult));

  const nextMilestone = Math.floor(nextStreak / 7);
  const earnedPass = nextMilestone > current.streakMilestoneAwarded;
  const nextBalance = current.restPasses + (earnedPass ? 1 : 0);
  const nextHistory: PassHistoryEntry[] = earnedPass
    ? [
        {
          id: `ph-${Date.now()}`,
          date: todayKey,
          kind: 'earned',
          note: `Earned for ${nextStreak}-day study streak`,
          balanceAfter: nextBalance,
        },
        ...current.passHistory.slice(0, 59),
      ]
    : current.passHistory;

  const next: StudyProgressState = {
    ...current,
    xp: Math.max(0, current.xp + gainedXp),
    streakDays: nextStreak,
    longestStreak: Math.max(current.longestStreak, nextStreak),
    restPasses: nextBalance,
    streakMilestoneAwarded: Math.max(current.streakMilestoneAwarded, nextMilestone),
    lastStudyDate: todayKey,
    lastCheckedDate: todayKey,
    comebackMessage: null,
    sessionsCompleted: current.sessionsCompleted + (kind === 'session' ? 1 : 0),
    assignmentsCompleted: current.assignmentsCompleted + (kind === 'assignment' ? 1 : 0),
    archiveNotesSaved: current.archiveNotesSaved + (kind === 'notes' ? 1 : 0),
    passHistory: nextHistory,
  };
  saveStudyProgress(next);
  return { state: next, earnedPass, gainedXp };
}

/** Redeem 1 or more Rest Passes (tears exact count from balance). */
export function useRestPass(
  todayKey: string,
  note?: string,
  count = 1
): StudyProgressState {
  const current = loadStudyProgress(todayKey);
  const toUse = Math.max(1, Math.min(current.restPasses, Math.floor(count)));
  if (current.restPasses <= 0 || toUse <= 0) return current;

  const nextBalance = Math.max(0, current.restPasses - toUse);
  const entry: PassHistoryEntry = {
    id: `ph-${Date.now()}`,
    date: todayKey,
    kind: 'used',
    note: note || `Tore ${toUse} Rest Pass${toUse === 1 ? '' : 'es'} to rest guilt-free`,
    balanceAfter: nextBalance,
  };
  const next: StudyProgressState = {
    ...current,
    restPasses: nextBalance,
    lastStudyDate: todayKey,
    lastCheckedDate: todayKey,
    pendingMissedPrompt: false,
    comebackMessage: null,
    passHistory: [entry, ...current.passHistory.slice(0, 59)],
  };
  saveStudyProgress(next);
  return next;
}

/** Claim a Rest Pass earned from completing the daily Earn-a-Pass challenge (1h+ studied today). */
export function claimDailyEarnedPass(todayKey: string, todayHours: number): StudyProgressState | null {
  const current = loadStudyProgress(todayKey);
  if (todayHours < 1 || current.earnChallengeDate === todayKey) return null;
  const nextBalance = current.restPasses + 1;
  const entry: PassHistoryEntry = {
    id: `ph-earn-${Date.now()}`,
    date: todayKey,
    kind: 'earned',
    note: 'Earned via 1h+ daily focus challenge',
    balanceAfter: nextBalance,
  };
  const next: StudyProgressState = {
    ...current,
    restPasses: nextBalance,
    earnChallengeDate: todayKey,
    passHistory: [entry, ...current.passHistory.slice(0, 59)],
  };
  saveStudyProgress(next);
  return next;
}

/** Claim a milestone prize unlocked by reaching a level. */
export function claimLevelReward(level: number, todayKey: string): StudyProgressState | null {
  const current = loadStudyProgress(todayKey);
  const reward = LEVEL_REWARDS.find((r) => r.level === level);
  if (!reward) return null;
  const info = getLevelFromXp(current.xp);
  if (info.level < level) return null;
  if (current.claimedLevelRewards.includes(level)) return null;

  const nextPasses = current.restPasses + (reward.restPassBonus || 0);
  const nextXp = current.xp + (reward.xpBonus || 0);
  const nextMult = Math.round(((current.xpMultiplier || 1) + (reward.xpMultiplierAdd || 0)) * 100) / 100;

  const nextHistory: PassHistoryEntry[] = reward.restPassBonus
    ? [
        {
          id: `ph-lvl-${Date.now()}`,
          date: todayKey,
          kind: 'earned',
          note: `Level ${level} Prize: +${reward.restPassBonus} Rest Pass${reward.restPassBonus === 1 ? '' : 'es'}`,
          balanceAfter: nextPasses,
        },
        ...current.passHistory.slice(0, 59),
      ]
    : current.passHistory;

  const next: StudyProgressState = {
    ...current,
    xp: nextXp,
    restPasses: nextPasses,
    xpMultiplier: nextMult,
    claimedLevelRewards: [...current.claimedLevelRewards, level],
    passHistory: nextHistory,
  };
  saveStudyProgress(next);
  return next;
}

export function skipRestPass(todayKey: string): StudyProgressState {
  const current = loadStudyProgress(todayKey);
  const penaltyXp = Math.min(current.xp, MISSED_DAY_XP_PENALTY);
  const next: StudyProgressState = {
    ...current,
    xp: Math.max(0, current.xp - penaltyXp),
    streakDays: 0,
    streakMilestoneAwarded: 0,
    lastCheckedDate: todayKey,
    pendingMissedPrompt: false,
    comebackMessage: `Rest Pass saved, penalty applied (-${penaltyXp} XP & streak reset). Complete a session to rebuild!`,
  };
  saveStudyProgress(next);
  return next;
}

export function addBonusRestPassForTesting(todayKey: string): StudyProgressState {
  const current = loadStudyProgress(todayKey);
  const nextBalance = current.restPasses + 1;
  const entry: PassHistoryEntry = {
    id: `ph-${Date.now()}`,
    date: todayKey,
    kind: 'earned',
    note: 'Bonus pass added',
    balanceAfter: nextBalance,
  };
  const next: StudyProgressState = {
    ...current,
    restPasses: nextBalance,
    passHistory: [entry, ...current.passHistory.slice(0, 59)],
  };
  saveStudyProgress(next);
  return next;
}

export function computeLongestStreakFromDates(dateHoursMap: Record<string, number>): number {
  const activeDates = Object.keys(dateHoursMap)
    .filter((k) => (dateHoursMap[k] || 0) > 0)
    .sort();
  if (activeDates.length === 0) return 0;
  let longest = 1;
  let run = 1;
  for (let i = 1; i < activeDates.length; i++) {
    if (diffDays(activeDates[i - 1], activeDates[i]) === 1) {
      run++;
      if (run > longest) longest = run;
    } else if (diffDays(activeDates[i - 1], activeDates[i]) > 1) {
      run = 1;
    }
  }
  return longest;
}
