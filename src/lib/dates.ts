export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function formatHour(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const whole = Math.floor(normalized);
  const mins = Math.round((normalized - whole) * 60);
  const suffix = whole >= 12 ? 'PM' : 'AM';
  const h12 = whole % 12 === 0 ? 12 : whole % 12;
  if (mins === 0) return `${h12}:00 ${suffix}`;
  return `${h12}:${String(mins).padStart(2, '0')} ${suffix}`;
}

export function formatHourShort(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const whole = Math.floor(normalized);
  const suffix = whole >= 12 ? 'p' : 'a';
  const h12 = whole % 12 === 0 ? 12 : whole % 12;
  return `${h12}${suffix}`;
}

export function formatReadableDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getMonthGrid(year: number, monthIndex: number): { dateKey: string; inMonth: boolean; day: number }[] {
  const first = new Date(year, monthIndex, 1);
  const startDay = first.getDay(); // 0=Sun
  const startDate = new Date(year, monthIndex, 1 - startDay);
  const cells: { dateKey: string; inMonth: boolean; day: number }[] = [];
  for (let i = 0; i < 42; i++) {
    const dt = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
    cells.push({
      dateKey: toDateKey(dt),
      inMonth: dt.getMonth() === monthIndex,
      day: dt.getDate(),
    });
  }
  return cells;
}

export function getWeekDates(anchorDateKey: string): string[] {
  const [y, m, d] = anchorDateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const start = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() - dt.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const next = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return toDateKey(next);
  });
}

export function computeStreak(completedDates: string[], todayKey: string = toDateKey()): number {
  const set = new Set(completedDates);
  let streak = 0;
  let cursor = set.has(todayKey) ? todayKey : addDays(todayKey, -1);
  while (set.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function makeId(prefix: string = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}
