/**
 * Unified Subjects Store shared across Study Archive, Study Garden, and Study Helper.
 * Ensures zero duplicate subjects and keeps XP / study hours synced across sections.
 */

export interface SharedSubject {
  id: string;
  name: string;
  color: string;
  xp: number;
  minutesStudied: number;
  targetExamDate?: string;
  notes?: string;
  createdAt: string;
}

const STORAGE_KEY = 'grolan-subjects-v1';

const SUBJECT_PALETTE = [
  '#3b82f6', '#10b981', '#8b5cf6', '#f59e0b',
  '#ec4899', '#06b6d4', '#ef4444', '#14b8a6',
];

export function loadSharedSubjects(): SharedSubject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSharedSubjects(list: SharedSubject[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function ensureSharedSubject(name: string, color?: string): SharedSubject[] {
  const clean = name.trim();
  if (!clean) return loadSharedSubjects();
  const list = loadSharedSubjects();
  const exists = list.some((s) => s.name.toLowerCase() === clean.toLowerCase());
  if (exists) return list;
  const next: SharedSubject = {
    id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: clean,
    color: color || SUBJECT_PALETTE[list.length % SUBJECT_PALETTE.length],
    xp: 0,
    minutesStudied: 0,
    createdAt: new Date().toISOString(),
  };
  const updated = [...list, next];
  saveSharedSubjects(updated);
  return updated;
}

export function recordSubjectStudy(
  subjectName: string,
  xpDelta: number,
  minutesDelta = 0
): SharedSubject[] {
  const clean = subjectName.trim();
  if (!clean) return loadSharedSubjects();
  let list = ensureSharedSubject(clean);
  list = list.map((s) =>
    s.name.toLowerCase() === clean.toLowerCase()
      ? {
          ...s,
          xp: Math.max(0, s.xp + xpDelta),
          minutesStudied: Math.max(0, s.minutesStudied + minutesDelta),
        }
      : s
  );
  saveSharedSubjects(list);
  return list;
}

export function removeSharedSubject(id: string): SharedSubject[] {
  const list = loadSharedSubjects().filter((s) => s.id !== id);
  saveSharedSubjects(list);
  return list;
}
