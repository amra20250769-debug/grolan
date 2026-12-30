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

export const DEFAULT_TIMEZONE = 'Asia/Colombo';
const PREFS_TZ_KEY = 'grolan_user_prefs_v1';

export function getUserTimezone(): string {
  if (typeof window === 'undefined') return DEFAULT_TIMEZONE;
  try {
    const raw = localStorage.getItem(PREFS_TZ_KEY);
    if (!raw) return DEFAULT_TIMEZONE;
    const parsed = JSON.parse(raw) as { timezone?: string };
    return typeof parsed.timezone === 'string' && parsed.timezone ? parsed.timezone : DEFAULT_TIMEZONE;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

export function getUserTimeFormat(): '12h' | '24h' {
  if (typeof window === 'undefined') return '24h';
  try {
    const raw = localStorage.getItem(PREFS_TZ_KEY);
    if (!raw) return '24h';
    const parsed = JSON.parse(raw) as { timeFormat?: '12h' | '24h' };
    return parsed.timeFormat === '12h' ? '12h' : '24h';
  } catch {
    return '24h';
  }
}

export function getNowPartsInTz(date: Date = new Date(), tz: string = getUserTimezone()) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0);
    const hour = get('hour') % 24;
    const minute = get('minute');
    const year = get('year');
    const month = get('month');
    const day = get('day');
    return {
      dateKey: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      hour,
      minute,
      fractionalHour: hour + minute / 60,
      timeLabel24: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    };
  } catch {
    const hour = date.getHours();
    const minute = date.getMinutes();
    return {
      dateKey: toDateKey(date),
      hour,
      minute,
      fractionalHour: hour + minute / 60,
      timeLabel24: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    };
  }
}

export function formatClockPreference(hour: number, fmt: '12h' | '24h' = getUserTimeFormat()): string {
  const normalized = ((hour % 24) + 24) % 24;
  const whole = Math.floor(normalized);
  const mins = Math.round((normalized - whole) * 60) % 60;
  if (fmt === '12h') {
    const suffix = whole >= 12 ? 'PM' : 'AM';
    const h12 = whole % 12 === 0 ? 12 : whole % 12;
    return `${h12}:${String(mins).padStart(2, '0')} ${suffix}`;
  }
  return `${String(whole).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function formatRelativeSchedule(
  dateKey: string,
  startHour: number,
  durationHours: number = 0.75,
  now: Date = new Date(),
  tz: string = getUserTimezone()
): { label: string; isNow: boolean; isOverdue: boolean; minutesDiff: number } {
  const parts = getNowPartsInTz(now, tz);
  const [y1, m1, d1] = parts.dateKey.split('-').map(Number);
  const [y2, m2, d2] = dateKey.split('-').map(Number);
  const dayDelta = Math.round((new Date(y2, m2 - 1, d2).getTime() - new Date(y1, m1 - 1, d1).getTime()) / 86400000);

  if (dayDelta === 0 && parts.fractionalHour >= startHour && parts.fractionalHour < startHour + durationHours) {
    return { label: 'Now', isNow: true, isOverdue: false, minutesDiff: 0 };
  }

  const minutesDiff = Math.round(dayDelta * 1440 + (startHour - parts.fractionalHour) * 60);
  if (minutesDiff < 0) {
    const abs = Math.abs(minutesDiff);
    if (dayDelta < 0) {
      const days = Math.abs(dayDelta);
      return { label: `Overdue ${days}d`, isNow: false, isOverdue: true, minutesDiff };
    }
    if (abs < 60) return { label: `${abs}m ago`, isNow: false, isOverdue: true, minutesDiff };
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return { label: m > 0 ? `${h}h ${m}m ago` : `${h}h ago`, isNow: false, isOverdue: true, minutesDiff };
  }

  if (minutesDiff < 60) return { label: `in ${minutesDiff}m`, isNow: false, isOverdue: false, minutesDiff };
  if (dayDelta === 0) {
    const h = Math.floor(minutesDiff / 60);
    const m = minutesDiff % 60;
    return { label: m > 0 ? `in ${h}h ${m}m` : `in ${h}h`, isNow: false, isOverdue: false, minutesDiff };
  }
  if (dayDelta === 1) return { label: 'Tomorrow', isNow: false, isOverdue: false, minutesDiff };
  return { label: `in ${dayDelta}d`, isNow: false, isOverdue: false, minutesDiff };
}

export function formatRelativeTimestamp(timestampMs: number, nowMs: number = Date.now()): string {
  const diffMin = Math.round((nowMs - timestampMs) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const h = Math.floor(diffMin / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}
