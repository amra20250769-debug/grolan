import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ArrowUp, Check } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { SkyThemeConfig } from '../lib/skyTheme';
import { formatClockPreference, formatRelativeSchedule } from '../lib/dates';
import { TodaySoFarRing } from './ui/TodaySoFarRing';

const NOTE_TIMES_KEY = 'grolan-note-times-v1';

interface RightPanelProps {
  theme: SkyThemeConfig;
}

const BAR_COLORS = ['#30a8e6', '#f05f9a', '#646e88', '#8b5cf6', '#f59e0b'];

export function RightPanel({ theme }: RightPanelProps) {
  const { data, setDialHour, todayKey, getHealthLog, addJournalEntry, setActivePage, toggleTask } = usePlanner();
  const [noteDraft, setNoteDraft] = useState('');
  const [realNow, setRealNow] = useState(() => new Date());
  const [noteTimes, setNoteTimes] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(NOTE_TIMES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const id = window.setInterval(() => setRealNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const healthToday = getHealthLog(todayKey);

  // Pull real pending tasks, upcoming events & overdue items sorted chronologically
  const upcomingItems = useMemo(() => {
    const allEvents = data.events
      .filter((e) => e.date >= todayKey)
      .map((e) => ({
        id: `ev-${e.id}`,
        rawId: e.id,
        kind: 'event' as const,
        dateKey: e.date,
        title: e.title,
        hour: e.startHour,
        duration: e.durationHours || 1,
        subtitle: `${e.date === todayKey ? '' : `${e.date.slice(5)} · `}${formatClockPreference(e.startHour)}${e.location ? `, ${e.location}` : ''}`,
      }));

    const pendingTasks = data.tasks
      .filter((t) => !t.completed)
      .map((t) => ({
        id: `tk-${t.id}`,
        rawId: t.id,
        kind: 'task' as const,
        dateKey: t.date,
        title: t.title,
        hour: t.hour,
        duration: t.duration || 0.75,
        subtitle: `${t.date === todayKey ? '' : `${t.date.slice(5)} · `}${formatClockPreference(t.hour)}`,
      }));

    return [...allEvents, ...pendingTasks]
      .sort((a, b) => {
        if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey);
        return a.hour - b.hour;
      })
      .slice(0, 4);
  }, [data.events, data.tasks, todayKey]);

  const waterPct = Math.min(100, (healthToday.waterGlasses / Math.max(1, data.settings.waterGoal)) * 100);
  const stepsCount = Math.min(18000, Math.round((healthToday.movementMinutes || 0) * 118));
  const stepsPct = Math.min(100, (stepsCount / 8000) * 100);
  const habitsDone = data.habits.filter((h) => h.completedDates.includes(todayKey)).length;
  const habitsPct = data.habits.length > 0 ? Math.min(100, (habitsDone / data.habits.length) * 100) : 0;

  const quickNotes = useMemo(() => {
    return data.journalEntries.slice(0, 3).map((entry) => {
      const exactTime = noteTimes[`${entry.date}:${entry.body.slice(0, 32)}`] || noteTimes[entry.id];
      return {
        id: entry.id,
        time: exactTime || entry.date.slice(5),
        text: entry.body.length > 72 ? `${entry.body.slice(0, 72)}…` : entry.body,
      };
    });
  }, [data.journalEntries, noteTimes]);

  const handleAddNote = (e: FormEvent) => {
    e.preventDefault();
    const text = noteDraft.trim();
    if (!text) return;
    const now = new Date();
    const stamp = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const nextTimes = { ...noteTimes, [`${todayKey}:${text.slice(0, 32)}`]: stamp };
    setNoteTimes(nextTimes);
    try {
      localStorage.setItem(NOTE_TIMES_KEY, JSON.stringify(nextTimes));
    } catch {
      // ignore
    }
    addJournalEntry({
      title: text.slice(0, 36),
      date: todayKey,
      mood: healthToday.mood,
      prompt: 'Quick note',
      body: text,
      tags: ['note'],
    });
    setNoteDraft('');
  };

  return (
    <aside
      className="rounded-[30px] p-5 sm:p-6 flex flex-col gap-7 h-full"
      style={{
        background: theme.isDark
          ? 'rgba(22, 27, 48, 0.72)'
          : 'linear-gradient(175deg, rgba(255,255,255,0.78) 0%, rgba(255,244,249,0.68) 100%)',
        border: `1px solid ${theme.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.88)'}`,
        backdropFilter: 'blur(26px)',
        boxShadow: '0 22px 48px -28px rgba(45, 58, 92, 0.16), inset 0 1px 0 rgba(255,255,255,0.9)',
      }}
    >
      {/* Coming up */}
      <section>
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-[22px] font-normal tracking-tight" style={{ color: theme.textPrimary }}>
            Coming up
          </h2>
          <button
            type="button"
            onClick={() => setActivePage('calendar')}
            className="text-[11px] font-medium cursor-pointer opacity-75 hover:opacity-100"
            style={{ color: theme.textSecondary }}
          >
            View all
          </button>
        </div>

        <div className="space-y-2.5">
          {upcomingItems.length === 0 ? (
            <button
              type="button"
              onClick={() => setActivePage('calendar')}
              className="w-full rounded-2xl p-4 text-xs text-left cursor-pointer hover:opacity-90"
              style={{
                background: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.82)',
                color: theme.textMuted,
              }}
            >
              No pending tasks or events. Tap to add one!
            </button>
          ) : (
            upcomingItems.map((item, idx) => {
              const badge = formatRelativeSchedule(item.dateKey, item.hour, item.duration, realNow);
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (item.dateKey === todayKey) setDialHour(item.hour);
                    else setActivePage('calendar');
                  }}
                  className="w-full text-left rounded-[20px] px-3.5 py-3 flex items-center gap-2.5 cursor-pointer transition-transform hover:-translate-y-0.5"
                  style={{
                    background: theme.isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.92)',
                    boxShadow: theme.isDark ? 'none' : '0 8px 20px -14px rgba(32, 42, 68, 0.16)',
                  }}
                >
                  <span
                    className="w-1.5 h-9 rounded-full shrink-0"
                    style={{ background: badge.isOverdue ? '#ef4444' : BAR_COLORS[idx % BAR_COLORS.length] }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13.5px] font-medium truncate leading-snug" style={{ color: theme.textPrimary }}>
                      {item.title}
                    </p>
                    <p className="text-[11px] truncate mt-0.5 tabular-nums" style={{ color: badge.isOverdue ? '#ef4444' : theme.textMuted }}>
                      {item.subtitle}
                    </p>
                  </div>
                  {item.kind === 'task' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleTask(item.rawId);
                      }}
                      title="Mark done"
                      aria-label={`Mark ${item.title} done`}
                      className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors hover:opacity-85"
                      style={{
                        background: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(16, 185, 129, 0.14)',
                        color: theme.isDark ? '#86efac' : '#059669',
                      }}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <span
                    className="px-2 py-1 rounded-full text-[10.5px] font-medium shrink-0 tabular-nums"
                    style={{
                      background: badge.isNow
                        ? '#ffe029'
                        : badge.isOverdue
                          ? 'rgba(239, 68, 68, 0.15)'
                          : theme.isDark
                            ? 'rgba(255,255,255,0.12)'
                            : 'rgba(241, 243, 248, 0.95)',
                      color: badge.isNow ? '#18181b' : badge.isOverdue ? '#ef4444' : theme.textSecondary,
                    }}
                  >
                    {badge.label}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Today so far */}
      <section>
        <h2 className="text-[22px] font-normal tracking-tight mb-3.5" style={{ color: theme.textPrimary }}>
          Today so far
        </h2>
        <TodaySoFarRing
          waterPct={waterPct}
          stepsPct={stepsPct}
          habitsPct={habitsPct}
          isDark={theme.isDark}
        />
      </section>

      {/* Notes */}
      <section className="flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-[22px] font-normal tracking-tight" style={{ color: theme.textPrimary }}>
            Notes
          </h2>
        </div>

        <div className="divide-y flex-1" style={{ borderColor: theme.subtleBorder }}>
          {quickNotes.length === 0 ? (
            <p className="text-xs py-2" style={{ color: theme.textMuted }}>
              Jot a quick note below.
            </p>
          ) : (
            quickNotes.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setActivePage('journal')}
                className="w-full text-left py-3 first:pt-1 flex items-start gap-3 cursor-pointer hover:opacity-80 transition-opacity"
                style={{ borderColor: theme.subtleBorder }}
              >
                <span className="text-[11px] tabular-nums shrink-0 pt-0.5" style={{ color: theme.textMuted }}>
                  {n.time}
                </span>
                <p className="text-[13px] leading-snug" style={{ color: theme.textPrimary }}>
                  {n.text}
                </p>
              </button>
            ))
          )}
        </div>

        <form
          onSubmit={handleAddNote}
          className="mt-4 flex items-center gap-2 rounded-full pl-4 pr-1.5 py-1.5"
          style={{
            background: theme.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.92)',
            boxShadow: theme.isDark ? 'none' : '0 6px 18px -10px rgba(32,42,68,0.16)',
          }}
        >
          <input
            type="text"
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="Write a note"
            className="flex-1 bg-transparent text-[13px] focus:outline-none min-w-0"
            style={{ color: theme.textPrimary }}
          />
          <button
            type="submit"
            aria-label="Save note"
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-90 shrink-0"
            style={{
              background: theme.isDark ? '#ffe029' : '#18181b',
              color: theme.isDark ? '#18181b' : '#ffffff',
            }}
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </form>
      </section>
    </aside>
  );
}
