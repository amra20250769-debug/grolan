import { FormEvent, useMemo, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { SkyThemeConfig } from '../lib/skyTheme';
import { TodaySoFarRing } from './ui/TodaySoFarRing';

interface RightPanelProps {
  theme: SkyThemeConfig;
}

const BAR_COLORS = ['#30a8e6', '#f05f9a', '#646e88', '#8b5cf6', '#f59e0b'];

function formatClock24(hour: number): string {
  const norm = ((hour % 24) + 24) % 24;
  const h = Math.floor(norm);
  const m = Math.round((norm - h) * 60) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function formatCountdown(startHour: number, currentHour: number, duration: number): { label: string; isNow: boolean } {
  if (currentHour >= startHour && currentHour < startHour + duration) {
    return { label: 'Now', isNow: true };
  }
  const diff = startHour - currentHour;
  if (diff <= 0) return { label: 'Done', isNow: false };
  const totalMins = Math.round(diff * 60);
  if (totalMins < 60) return { label: `${totalMins}m`, isNow: false };
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return { label: m === 0 ? `${h}h` : `${h}h ${m}m`, isNow: false };
}

export function RightPanel({ theme }: RightPanelProps) {
  const { data, dialHour, setDialHour, todayKey, getHealthLog, addJournalEntry, setActivePage } = usePlanner();
  const [noteDraft, setNoteDraft] = useState('');

  const healthToday = getHealthLog(todayKey);

  const upcomingItems = useMemo(() => {
    const todayEvents = data.events
      .filter((e) => e.date === todayKey)
      .map((e) => ({
        id: `ev-${e.id}`,
        title: e.title,
        hour: e.startHour,
        duration: e.durationHours || 1,
        subtitle: e.location ? `${formatClock24(e.startHour)}, ${e.location}` : formatClock24(e.startHour),
      }));
    const todayTasks = data.tasks
      .filter((t) => t.date === todayKey && !t.completed)
      .map((t) => ({
        id: `tk-${t.id}`,
        title: t.title,
        hour: t.hour,
        duration: t.duration || 0.75,
        subtitle: formatClock24(t.hour),
      }));
    return [...todayEvents, ...todayTasks]
      .sort((a, b) => a.hour - b.hour)
      .slice(0, 3);
  }, [data.events, data.tasks, todayKey]);

  const waterPct = Math.min(100, (healthToday.waterGlasses / Math.max(1, data.settings.waterGoal)) * 100);
  const stepsCount = Math.min(12000, Math.round(healthToday.movementMinutes * 118));
  const stepsPct = Math.min(100, (stepsCount / 8000) * 100);
  const habitsDone = data.habits.filter((h) => h.completedDates.includes(todayKey)).length;
  const habitsPct = data.habits.length > 0 ? Math.min(100, (habitsDone / data.habits.length) * 100) : 0;

  const quickNotes = useMemo(() => {
    return data.journalEntries.slice(0, 3).map((entry, idx) => ({
      id: entry.id,
      time: idx === 0 ? '08:12' : idx === 1 ? '08:40' : '11:05',
      text: entry.body.length > 72 ? `${entry.body.slice(0, 72)}…` : entry.body,
    }));
  }, [data.journalEntries]);

  const handleAddNote = (e: FormEvent) => {
    e.preventDefault();
    const text = noteDraft.trim();
    if (!text) return;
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
        </div>

        <div className="space-y-2.5">
          {upcomingItems.length === 0 ? (
            <div
              className="rounded-2xl p-4 text-xs"
              style={{
                background: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.82)',
                color: theme.textMuted,
              }}
            >
              No blocks scheduled yet today.
            </div>
          ) : (
            upcomingItems.map((item, idx) => {
              const badge = formatCountdown(item.hour, dialHour, item.duration);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDialHour(item.hour)}
                  className="w-full text-left rounded-[20px] px-3.5 py-3 flex items-center gap-3 cursor-pointer transition-transform hover:-translate-y-0.5"
                  style={{
                    background: theme.isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.92)',
                    boxShadow: theme.isDark
                      ? 'none'
                      : '0 8px 20px -14px rgba(32, 42, 68, 0.16)',
                  }}
                >
                  <span
                    className="w-1.5 h-9 rounded-full shrink-0"
                    style={{ background: BAR_COLORS[idx % BAR_COLORS.length] }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-medium truncate leading-snug" style={{ color: theme.textPrimary }}>
                      {item.title}
                    </p>
                    <p className="text-[11.5px] truncate mt-0.5 tabular-nums" style={{ color: theme.textMuted }}>
                      {item.subtitle}
                    </p>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-full text-[11.5px] font-medium shrink-0 tabular-nums"
                    style={{
                      background: badge.isNow
                        ? '#ffe029'
                        : theme.isDark
                          ? 'rgba(255,255,255,0.12)'
                          : 'rgba(241, 243, 248, 0.95)',
                      color: badge.isNow ? '#18181b' : theme.textSecondary,
                    }}
                  >
                    {badge.label}
                  </span>
                </button>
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
