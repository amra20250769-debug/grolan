export type BadgeCategory =
  | 'Streaks'
  | 'Focus Time'
  | 'Sessions'
  | 'Levels & XP'
  | 'Archive & Notes'
  | 'Quests'
  | 'Balance'
  | 'Milestones';

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'mythic';

export type BadgeMascot =
  | 'sprout'
  | 'flame'
  | 'owl'
  | 'shield'
  | 'trophy'
  | 'crown'
  | 'star'
  | 'rocket'
  | 'book'
  | 'crystal'
  | 'moon'
  | 'sun'
  | 'lotus'
  | 'compass'
  | 'lightning'
  | 'gem';

export interface BadgeMetrics {
  xp: number;
  level: number;
  streakDays: number;
  longestStreak: number;
  totalStudyHours: number;
  sessionsCompleted: number;
  assignmentsCompleted: number;
  archiveNotesSaved: number;
  restPasses: number;
  passesUsedTotal: number;
  passesEarnedTotal: number;
  activeDaysCount: number;
  claimedRewardsCount: number;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  desc: string;
  category: BadgeCategory;
  tier: BadgeTier;
  mascot: BadgeMascot;
  color: string;
  check: (m: BadgeMetrics) => boolean;
}

export interface LevelReward {
  level: number;
  title: string;
  xpBonus?: number;
  restPassBonus?: number;
  xpMultiplierAdd?: number; // e.g. 0.05 = +5%
  perkLabel: string;
  mascot: BadgeMascot;
  color: string;
}

export const BADGE_CATEGORIES: BadgeCategory[] = [
  'Streaks',
  'Focus Time',
  'Sessions',
  'Levels & XP',
  'Archive & Notes',
  'Quests',
  'Balance',
  'Milestones',
];

export const TIER_COLORS: Record<BadgeTier, string> = {
  bronze: '#cd7f32',
  silver: '#94a3b8',
  gold: '#eab308',
  platinum: '#38bdf8',
  mythic: '#c084fc',
};

export const LEVEL_TITLES_50: string[] = [
  'Sprout Learner',
  'Seedling Reader',
  'Page Seeker',
  'Ink Apprentice',
  'Notebook Explorer',
  'Margin Thinker',
  'Steady Scholar',
  'Quiet Builder',
  'Focus Builder',
  'Lantern Keeper',
  'Dawn Student',
  'Chapter Walker',
  'Meadow Mind',
  'Pine Watcher',
  'Deep Scholar',
  'Insight Seeker',
  'Concept Crafter',
  'Memory Gardener',
  'Pattern Finder',
  'Knowledge Weaver',
  'Silver Quill',
  'Idea Botanist',
  'Calm Strategist',
  'Compass Scholar',
  'Summit Climber',
  'Amber Sage',
  'Clarity Master',
  'Grove Curator',
  'Mind Sculptor',
  'Dean of Calm',
  'Crystal Thinker',
  'Starlight Reader',
  'Horizon Keeper',
  'Oracle of Notes',
  'Sapphire Mind',
  'Lotus Architect',
  'Chronicle Keeper',
  'Radiant Scholar',
  'Emerald Mentor',
  'Grand Archivist',
  'Celestial Seeker',
  'Mythic Botanist',
  'Solar Luminary',
  'Astral Curator',
  'Eternal Scholar',
  'Obsidian Sage',
  'Crown of Focus',
  'Titan of Calm',
  'Sovereign Mind',
  'Garden Legend',
];

/**
 * Escalating total XP required to REACH a given level (1-indexed).
 * Level 1 = 0 XP, Level 2 = 120 XP, gently scaling so early levels feel brisk
 * and higher levels remain rewarding across months of study.
 */
export function totalXpForLevel(level: number): number {
  const lv = Math.max(1, Math.min(50, Math.floor(level)));
  if (lv <= 1) return 0;
  let total = 0;
  for (let i = 1; i < lv; i++) {
    total += 120 + (i - 1) * 35;
  }
  return total;
}

export function getLevelFromXp(xp: number) {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  while (level < 50 && safeXp >= totalXpForLevel(level + 1)) {
    level++;
  }
  const currentFloor = totalXpForLevel(level);
  const nextFloor = level < 50 ? totalXpForLevel(level + 1) : currentFloor + 1850;
  const xpIntoLevel = safeXp - currentFloor;
  const xpForNext = Math.max(1, nextFloor - currentFloor);
  const title = LEVEL_TITLES_50[Math.min(LEVEL_TITLES_50.length - 1, level - 1)];
  return {
    level,
    title,
    xpIntoLevel,
    xpForNext,
    pct: level >= 50 ? 100 : Math.min(100, Math.round((xpIntoLevel / xpForNext) * 100)),
    isMax: level >= 50,
  };
}

/** Gamified prizes unlocked at milestone levels (levels 2..50). */
export const LEVEL_REWARDS: LevelReward[] = [
  { level: 2, title: 'Starter Pouch', xpBonus: 40, perkLabel: '+40 Bonus XP', mascot: 'sprout', color: '#10b981' },
  { level: 3, title: 'Rest Token', restPassBonus: 1, perkLabel: '+1 Rest Pass', mascot: 'shield', color: '#ec4899' },
  { level: 4, title: 'Spark Aura', xpMultiplierAdd: 0.05, perkLabel: '+5% XP Boost', mascot: 'lightning', color: '#f59e0b' },
  { level: 5, title: 'Bronze Chest', xpBonus: 100, restPassBonus: 1, perkLabel: '+100 XP & +1 Pass', mascot: 'trophy', color: '#cd7f32' },
  { level: 7, title: 'Owl Emblem', xpBonus: 120, perkLabel: '+120 Bonus XP', mascot: 'owl', color: '#6366f1' },
  { level: 8, title: 'Lantern Glow', xpMultiplierAdd: 0.05, perkLabel: '+5% XP Boost (10%)', mascot: 'sun', color: '#eab308' },
  { level: 10, title: 'Silver Vault', xpBonus: 200, restPassBonus: 1, perkLabel: '+200 XP & +1 Pass', mascot: 'gem', color: '#38bdf8' },
  { level: 12, title: 'Bookworm Gift', xpBonus: 180, perkLabel: '+180 Bonus XP', mascot: 'book', color: '#14b8a6' },
  { level: 15, title: 'Deep Scholar Pack', xpBonus: 250, restPassBonus: 2, xpMultiplierAdd: 0.05, perkLabel: '+250 XP, +2 Passes & +5% XP', mascot: 'crystal', color: '#8b5cf6' },
  { level: 18, title: 'Moonlit Rest', restPassBonus: 1, xpBonus: 220, perkLabel: '+1 Pass & +220 XP', mascot: 'moon', color: '#60a5fa' },
  { level: 20, title: 'Golden Chest', xpBonus: 400, restPassBonus: 2, perkLabel: '+400 XP & +2 Passes', mascot: 'crown', color: '#eab308' },
  { level: 22, title: 'Compass Charm', xpMultiplierAdd: 0.05, perkLabel: '+5% XP Boost (20%)', mascot: 'compass', color: '#0ea5e9' },
  { level: 25, title: 'Summit Crate', xpBonus: 500, restPassBonus: 2, perkLabel: '+500 XP & +2 Passes', mascot: 'rocket', color: '#f97316' },
  { level: 28, title: 'Lotus Peace', restPassBonus: 2, perkLabel: '+2 Rest Passes', mascot: 'lotus', color: '#f472b6' },
  { level: 30, title: 'Dean’s Treasury', xpBonus: 700, restPassBonus: 2, xpMultiplierAdd: 0.05, perkLabel: '+700 XP, +2 Passes & +5% XP', mascot: 'trophy', color: '#a855f7' },
  { level: 35, title: 'Sapphire Relic', xpBonus: 900, restPassBonus: 3, perkLabel: '+900 XP & +3 Passes', mascot: 'gem', color: '#06b6d4' },
  { level: 40, title: 'Archivist Crown', xpBonus: 1200, restPassBonus: 3, xpMultiplierAdd: 0.05, perkLabel: '+1200 XP, +3 Passes & +5% XP', mascot: 'crown', color: '#fbbf24' },
  { level: 45, title: 'Astral Vault', xpBonus: 1500, restPassBonus: 3, perkLabel: '+1500 XP & +3 Passes', mascot: 'star', color: '#c084fc' },
  { level: 50, title: 'Legend’s Sanctuary', xpBonus: 2500, restPassBonus: 5, xpMultiplierAdd: 0.1, perkLabel: '+2500 XP, +5 Passes & +10% XP', mascot: 'crown', color: '#f43f5e' },
];

function tierForIdx(i: number, total: number): BadgeTier {
  const ratio = i / Math.max(1, total - 1);
  if (ratio < 0.25) return 'bronze';
  if (ratio < 0.5) return 'silver';
  if (ratio < 0.72) return 'gold';
  if (ratio < 0.9) return 'platinum';
  return 'mythic';
}

const STREAK_STEPS = [
  1, 2, 3, 4, 5, 6, 7, 10, 14, 21, 28, 30, 45, 60, 90, 120, 150, 180,
];
const STREAK_TITLES = [
  'First Dawn', 'Twin Flames', '3-Day Habit', 'Steady Rhythm', 'Workweek Fire',
  'Six Straight', 'Full Week', 'Tenacity', 'Fortnight Flame', 'Habit Locked',
  'Four-Week Flow', 'Month Keeper', 'Season Sparks', 'Iron Routine', 'Quarter Legend',
  'Half-Year Lit', 'Unbroken Path', 'Eternal Ember',
];
const STREAK_COLORS = ['#f97316', '#ef4444', '#fb923c', '#f59e0b', '#ec4899', '#e11d48'];

const HOUR_STEPS = [
  0.5, 1, 2, 3, 5, 8, 10, 15, 20, 30, 40, 50, 75, 100, 150, 200, 300, 500,
];
const HOUR_TITLES = [
  'First Half-Hour', 'One Hour In', 'Study Spark', 'Quiet Trio', 'Five-Hour Bloom',
  'Full Workday', 'Ten-Hour Mark', 'Focused Scholar', 'Deep Diver', 'Thirty-Hour Grove',
  'Forty-Hour Craft', 'Half-Century', 'Dedicated Mind', 'Centurion', 'Lantern Master',
  'Two-Hundred Club', 'Sage of Hours', 'Time Weaver',
];

const SESSION_STEPS = [
  1, 2, 3, 5, 8, 10, 15, 20, 25, 35, 50, 75, 100, 125, 150, 200,
];
const SESSION_TITLES = [
  'First Bell', 'Double Focus', 'Trio Session', 'Flow Starter', 'Steady Sprint',
  'Ten Bells', 'Deep Cadence', 'Clock Keeper', 'Silver Chime', 'Momentum Pro',
  'Fifty Sprints', 'Zen Engine', 'Hundred Bells', 'Focus Knight', 'Timer Sage',
  'Unstoppable',
];

const XP_LEVEL_SPECS: Array<{ id: string; title: string; desc: string; mascot: BadgeMascot; color: string; check: (m: BadgeMetrics) => boolean }> = [
  { id: 'xp-20', title: 'First Spark', desc: 'Earn 20 XP', mascot: 'star', color: '#f59e0b', check: (m) => m.xp >= 20 },
  { id: 'xp-100', title: 'Bright Ember', desc: 'Reach 100 XP', mascot: 'lightning', color: '#eab308', check: (m) => m.xp >= 100 },
  { id: 'xp-250', title: 'Rising Scholar', desc: 'Reach 250 XP', mascot: 'sun', color: '#f59e0b', check: (m) => m.xp >= 250 },
  { id: 'xp-500', title: 'Golden Mind', desc: 'Reach 500 XP', mascot: 'trophy', color: '#eab308', check: (m) => m.xp >= 500 },
  { id: 'xp-1000', title: 'Kilo Scholar', desc: 'Reach 1,000 XP', mascot: 'crystal', color: '#0ea5e9', check: (m) => m.xp >= 1000 },
  { id: 'xp-2000', title: 'Radiant Brain', desc: 'Reach 2,000 XP', mascot: 'gem', color: '#6366f1', check: (m) => m.xp >= 2000 },
  { id: 'xp-3500', title: 'Luminous Sage', desc: 'Reach 3,500 XP', mascot: 'crown', color: '#8b5cf6', check: (m) => m.xp >= 3500 },
  { id: 'xp-5000', title: 'Vault of Light', desc: 'Reach 5,000 XP', mascot: 'star', color: '#a855f7', check: (m) => m.xp >= 5000 },
  { id: 'xp-10000', title: 'Ten-K Legend', desc: 'Reach 10,000 XP', mascot: 'crown', color: '#ec4899', check: (m) => m.xp >= 10000 },
  { id: 'lvl-2', title: 'Level 2 Reached', desc: 'Unlock Level 2', mascot: 'sprout', color: '#10b981', check: (m) => m.level >= 2 },
  { id: 'lvl-5', title: 'Level 5 Scholar', desc: 'Reach Level 5', mascot: 'owl', color: '#14b8a6', check: (m) => m.level >= 5 },
  { id: 'lvl-10', title: 'Double Digits', desc: 'Reach Level 10', mascot: 'rocket', color: '#3b82f6', check: (m) => m.level >= 10 },
  { id: 'lvl-15', title: 'Crystal Tier', desc: 'Reach Level 15', mascot: 'crystal', color: '#6366f1', check: (m) => m.level >= 15 },
  { id: 'lvl-20', title: 'Golden Dean', desc: 'Reach Level 20', mascot: 'trophy', color: '#eab308', check: (m) => m.level >= 20 },
  { id: 'lvl-25', title: 'Quarter-Way Hero', desc: 'Reach Level 25', mascot: 'compass', color: '#0ea5e9', check: (m) => m.level >= 25 },
  { id: 'lvl-30', title: 'Elder Sage', desc: 'Reach Level 30', mascot: 'lotus', color: '#a855f7', check: (m) => m.level >= 30 },
  { id: 'lvl-40', title: 'Grand Archivist', desc: 'Reach Level 40', mascot: 'crown', color: '#f59e0b', check: (m) => m.level >= 40 },
  { id: 'lvl-50', title: 'Garden Legend', desc: 'Reach max Level 50', mascot: 'crown', color: '#f43f5e', check: (m) => m.level >= 50 },
];

const NOTES_STEPS = [1, 2, 3, 5, 8, 10, 15, 20, 30, 40, 50, 75, 100, 150];
const NOTES_TITLES = [
  'First Page', 'Note Collector', 'Curator', 'Binder Builder', 'Memory Vault',
  'Desk Librarian', 'Archivist', 'Shelf Keeper', 'Ink Chronicler', 'Atlas Writer',
  'Library Founder', 'Lore Master', 'Grand Codex', 'Immortal Archive',
];

const QUEST_STEPS = [1, 2, 3, 5, 8, 10, 15, 20, 25, 35, 50, 75, 100, 150];
const QUEST_TITLES = [
  'First Quest', 'Task Starter', 'Quest Crusher', 'Deadline Tamer', 'Checkmark Pro',
  'Ten Cleared', 'Goal Seeker', 'Mission Ready', 'Silver Slayer', 'Streak Solver',
  'Fifty Conquered', 'Quest Captain', 'Hundred Hero', 'Legend Finisher',
];

const BALANCE_SPECS: Array<{ id: string; title: string; desc: string; mascot: BadgeMascot; color: string; check: (m: BadgeMetrics) => boolean }> = [
  { id: 'bal-hold1', title: 'Balanced Life', desc: 'Hold 1 Rest Pass', mascot: 'shield', color: '#ec4899', check: (m) => m.restPasses >= 1 },
  { id: 'bal-hold2', title: 'Safety Net', desc: 'Hold 2 Rest Passes', mascot: 'lotus', color: '#d946ef', check: (m) => m.restPasses >= 2 },
  { id: 'bal-hold3', title: 'Zen Vault', desc: 'Hold 3 Rest Passes', mascot: 'moon', color: '#818cf8', check: (m) => m.restPasses >= 3 },
  { id: 'bal-hold5', title: 'Rest Collector', desc: 'Hold 5 Rest Passes', mascot: 'moon', color: '#38bdf8', check: (m) => m.restPasses >= 5 },
  { id: 'bal-use1', title: 'Guilt-Free Break', desc: 'Use 1 Rest Pass', mascot: 'moon', color: '#a855f7', check: (m) => m.passesUsedTotal >= 1 },
  { id: 'bal-use3', title: 'Kind to Yourself', desc: 'Use 3 Rest Passes', mascot: 'lotus', color: '#f472b6', check: (m) => m.passesUsedTotal >= 3 },
  { id: 'bal-use5', title: 'Master of Pace', desc: 'Use 5 Rest Passes', mascot: 'sun', color: '#fb7185', check: (m) => m.passesUsedTotal >= 5 },
  { id: 'bal-use10', title: 'Sustainable Hero', desc: 'Use 10 Rest Passes', mascot: 'shield', color: '#c084fc', check: (m) => m.passesUsedTotal >= 10 },
  { id: 'bal-earn1', title: 'Pass Earner', desc: 'Earn 1 Rest Pass', mascot: 'star', color: '#ec4899', check: (m) => m.passesEarnedTotal >= 1 },
  { id: 'bal-earn3', title: 'Streak Saver', desc: 'Earn 3 Rest Passes', mascot: 'gem', color: '#a855f7', check: (m) => m.passesEarnedTotal >= 3 },
  { id: 'bal-earn5', title: 'Harmony Keeper', desc: 'Earn 5 Rest Passes', mascot: 'crown', color: '#8b5cf6', check: (m) => m.passesEarnedTotal >= 5 },
  { id: 'bal-earn10', title: 'Lotus Legend', desc: 'Earn 10 Rest Passes', mascot: 'lotus', color: '#e879f9', check: (m) => m.passesEarnedTotal >= 10 },
  { id: 'bal-days3', title: 'Three Active Days', desc: 'Study on 3 different days', mascot: 'sprout', color: '#34d399', check: (m) => m.activeDaysCount >= 3 },
  { id: 'bal-days10', title: 'Ten Active Days', desc: 'Study on 10 different days', mascot: 'compass', color: '#10b981', check: (m) => m.activeDaysCount >= 10 },
  { id: 'bal-days30', title: 'Thirty Active Days', desc: 'Study on 30 different days', mascot: 'sun', color: '#059669', check: (m) => m.activeDaysCount >= 30 },
  { id: 'bal-days100', title: 'Hundred-Day Garden', desc: 'Study on 100 different days', mascot: 'crown', color: '#047857', check: (m) => m.activeDaysCount >= 100 },
];

const MILESTONE_SPECS: Array<{ id: string; title: string; desc: string; mascot: BadgeMascot; color: string; check: (m: BadgeMetrics) => boolean }> = [
  { id: 'mil-rw1', title: 'First Prize', desc: 'Claim 1 level reward', mascot: 'trophy', color: '#f59e0b', check: (m) => m.claimedRewardsCount >= 1 },
  { id: 'mil-rw3', title: 'Chest Opener', desc: 'Claim 3 level rewards', mascot: 'gem', color: '#38bdf8', check: (m) => m.claimedRewardsCount >= 3 },
  { id: 'mil-rw5', title: 'Treasure Hunter', desc: 'Claim 5 level rewards', mascot: 'crystal', color: '#8b5cf6', check: (m) => m.claimedRewardsCount >= 5 },
  { id: 'mil-rw10', title: 'Vault Master', desc: 'Claim 10 level rewards', mascot: 'crown', color: '#eab308', check: (m) => m.claimedRewardsCount >= 10 },
  { id: 'mil-rw15', title: 'Royal Collector', desc: 'Claim all major chests', mascot: 'crown', color: '#f43f5e', check: (m) => m.claimedRewardsCount >= 15 },
  { id: 'mil-all1', title: 'Well Rounded', desc: '1 session, 1 note & 1 quest', mascot: 'compass', color: '#0ea5e9', check: (m) => m.sessionsCompleted >= 1 && m.archiveNotesSaved >= 1 && m.assignmentsCompleted >= 1 },
  { id: 'mil-all5', title: 'Scholar Trio', desc: '5 sessions, 5 notes & 5 quests', mascot: 'owl', color: '#6366f1', check: (m) => m.sessionsCompleted >= 5 && m.archiveNotesSaved >= 5 && m.assignmentsCompleted >= 5 },
  { id: 'mil-all10', title: 'Triple Threat', desc: '10 sessions, 10 notes & 10 quests', mascot: 'rocket', color: '#ec4899', check: (m) => m.sessionsCompleted >= 10 && m.archiveNotesSaved >= 10 && m.assignmentsCompleted >= 10 },
  { id: 'mil-poly', title: 'Polymath', desc: 'Level 10 + 10h + 10 notes', mascot: 'book', color: '#14b8a6', check: (m) => m.level >= 10 && m.totalStudyHours >= 10 && m.archiveNotesSaved >= 10 },
  { id: 'mil-zen', title: 'Calm Colossus', desc: '14-day streak + 2 Rest Passes', mascot: 'lotus', color: '#a855f7', check: (m) => m.longestStreak >= 14 && m.restPasses >= 2 },
  { id: 'mil-spr', title: 'Sprout Keeper', desc: 'Complete your first hour', mascot: 'sprout', color: '#10b981', check: (m) => m.totalStudyHours >= 1 },
  { id: 'mil-sun', title: 'Morning Owl', desc: '7-day streak & 5 sessions', mascot: 'sun', color: '#f59e0b', check: (m) => m.longestStreak >= 7 && m.sessionsCompleted >= 5 },
  { id: 'mil-moon', title: 'Night Lantern', desc: '25 sessions & 250 XP', mascot: 'moon', color: '#60a5fa', check: (m) => m.sessionsCompleted >= 25 && m.xp >= 250 },
  { id: 'mil-titan', title: 'Study Titan', desc: 'Level 25 & 100 hours logged', mascot: 'lightning', color: '#f97316', check: (m) => m.level >= 25 && m.totalStudyHours >= 100 },
  { id: 'mil-my1', title: 'Meadow Sovereign', desc: '30-day streak & 50 quests', mascot: 'crown', color: '#eab308', check: (m) => m.longestStreak >= 30 && m.assignmentsCompleted >= 50 },
  { id: 'mil-my2', title: 'Garden Immortal', desc: 'Level 50 & 500 hours studied', mascot: 'star', color: '#c084fc', check: (m) => m.level >= 50 && m.totalStudyHours >= 500 },
];

export const BADGE_CATALOG: BadgeDefinition[] = [
  // 18 Streak badges
  ...STREAK_STEPS.map((days, i): BadgeDefinition => ({
    id: `streak-${days}`,
    title: STREAK_TITLES[i],
    desc: `Hit a ${days}-day study streak`,
    category: 'Streaks',
    tier: tierForIdx(i, STREAK_STEPS.length),
    mascot: i >= 12 ? 'crown' : i >= 6 ? 'flame' : 'sprout',
    color: STREAK_COLORS[i % STREAK_COLORS.length],
    check: (m) => Math.max(m.longestStreak, m.streakDays) >= days,
  })),
  // 18 Focus Time badges
  ...HOUR_STEPS.map((hrs, i): BadgeDefinition => ({
    id: `hours-${hrs}`,
    title: HOUR_TITLES[i],
    desc: `Log ${hrs} total study hour${hrs === 1 ? '' : 's'}`,
    category: 'Focus Time',
    tier: tierForIdx(i, HOUR_STEPS.length),
    mascot: i >= 12 ? 'crystal' : i >= 6 ? 'sun' : 'owl',
    color: ['#10b981', '#0ea5e9', '#14b8a6', '#22c55e', '#3b82f6'][i % 5],
    check: (m) => m.totalStudyHours >= hrs,
  })),
  // 16 Sessions badges
  ...SESSION_STEPS.map((cnt, i): BadgeDefinition => ({
    id: `session-${cnt}`,
    title: SESSION_TITLES[i],
    desc: `Finish ${cnt} focus session${cnt === 1 ? '' : 's'}`,
    category: 'Sessions',
    tier: tierForIdx(i, SESSION_STEPS.length),
    mascot: i >= 10 ? 'rocket' : i >= 5 ? 'lightning' : 'star',
    color: ['#6366f1', '#8b5cf6', '#a855f7', '#3b82f6'][i % 4],
    check: (m) => m.sessionsCompleted >= cnt,
  })),
  // 18 Levels & XP badges
  ...XP_LEVEL_SPECS.map((s, i): BadgeDefinition => ({
    ...s,
    category: 'Levels & XP',
    tier: tierForIdx(i, XP_LEVEL_SPECS.length),
  })),
  // 14 Archive & Notes badges
  ...NOTES_STEPS.map((cnt, i): BadgeDefinition => ({
    id: `notes-${cnt}`,
    title: NOTES_TITLES[i],
    desc: `Save ${cnt} archive note${cnt === 1 ? '' : 's'} or resource${cnt === 1 ? '' : 's'}`,
    category: 'Archive & Notes',
    tier: tierForIdx(i, NOTES_STEPS.length),
    mascot: i >= 9 ? 'crystal' : 'book',
    color: ['#14b8a6', '#06b6d4', '#0ea5e9', '#10b981'][i % 4],
    check: (m) => m.archiveNotesSaved >= cnt,
  })),
  // 14 Quests badges
  ...QUEST_STEPS.map((cnt, i): BadgeDefinition => ({
    id: `quest-${cnt}`,
    title: QUEST_TITLES[i],
    desc: `Complete ${cnt} assignment${cnt === 1 ? '' : 's'} or quest${cnt === 1 ? '' : 's'}`,
    category: 'Quests',
    tier: tierForIdx(i, QUEST_STEPS.length),
    mascot: i >= 9 ? 'trophy' : i >= 4 ? 'compass' : 'shield',
    color: ['#f97316', '#f59e0b', '#fb7185', '#eab308'][i % 4],
    check: (m) => m.assignmentsCompleted >= cnt,
  })),
  // 16 Balance & Rest Pass badges (sanitize mascot)
  ...BALANCE_SPECS.map((s, i): BadgeDefinition => ({
    ...s,
    mascot: (s.mascot as string) === 'cloud' ? 'moon' : s.mascot,
    category: 'Balance',
    tier: tierForIdx(i, BALANCE_SPECS.length),
  })),
  // 16 Milestone badges
  ...MILESTONE_SPECS.map((s, i): BadgeDefinition => ({
    ...s,
    category: 'Milestones',
    tier: tierForIdx(i, MILESTONE_SPECS.length),
  })),
];
