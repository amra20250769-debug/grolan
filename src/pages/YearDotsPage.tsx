import { useMemo, useState } from 'react';
import { Eraser } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { SkyThemeConfig } from '../lib/skyTheme';
import { MoodType } from '../types/planner';

interface YearDotsPageProps {
  theme: SkyThemeConfig;
}

const MOOD_META: { id: MoodType; label: string; color: string }[] = [
  { id: 'radiant', label: 'Radiant', color: '#f4b942' },
  { id: 'calm', label: 'Calm', color: '#5cb8a5' },
  { id: 'steady', label: 'Steady', color: '#5490c9' },
  { id: 'tired', label: 'Tired', color: '#9c83c9' },
  { id: 'low', label: 'Low', color: '#d46b7a' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function YearDotsPage({ theme }: YearDotsPageProps) {
  const { data, todayKey, setYearMood } = usePlanner();
  const year = new Date().getFullYear();
  const [brush, setBrush] = useState<MoodType | 'erase'>('radiant');

  const counts = useMemo(() => {
    const c: Record<MoodType, number> = { radiant: 0, calm: 0, steady: 0, tired: 0, low: 0 };
    Object.entries(data.yearMoods).forEach(([k, v]) => {
      if (k.startsWith(`${year}-`) && c[v] !== undefined) c[v]++;
    });
    return c;
  }, [data.yearMoods, year]);

  const totalLogged = Object.values(counts).reduce((a, b) => a + b, 0);

  const monthGrids = useMemo(() => {
    return MONTHS.map((name, monthIdx) => {
      const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
      const days = Array.from({ length: daysInMonth }, (_, i) => {
        const day = i + 1;
        const key = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        return { key, day };
      });
      return { name, monthIdx, days };
    });
  }, [year]);

  const moodColor = (mood?: MoodType) => MOOD_META.find((m) => m.id === mood)?.color;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight" style={{ color: theme.textPrimary }}>
            Year in Dots · {year}
          </h1>
          <p className="text-sm mt-1" style={{ color: theme.textSecondary }}>
            Pick a mood brush and tap any day dot to paint your emotional mosaic across the whole year.
          </p>
        </div>

        <div className="text-right">
          <div className="text-xs" style={{ color: theme.textMuted }}>Days painted</div>
          <div className="font-display text-2xl font-semibold tabular-nums" style={{ color: theme.textPrimary }}>
            {totalLogged}
          </div>
        </div>
      </div>

      {/* Mood Brush Palette & Summary */}
      <section className="sunny-glass rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {MOOD_META.map((m) => {
            const active = brush === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setBrush(m.id)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 border cursor-pointer transition-transform active:scale-95"
                style={{
                  background: active ? theme.accentSoft : theme.subtleBg,
                  borderColor: active ? m.color : theme.subtleBorder,
                  color: theme.textPrimary,
                }}
              >
                <span className="w-3 h-3 rounded-full" style={{ background: m.color }} />
                <span>{m.label}</span>
                <span className="tabular-nums opacity-70">{counts[m.id]}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setBrush('erase')}
            className="px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 border cursor-pointer"
            style={{
              background: brush === 'erase' ? theme.accentSoft : theme.subtleBg,
              borderColor: brush === 'erase' ? theme.accent : theme.subtleBorder,
              color: theme.textSecondary,
            }}
          >
            <Eraser className="w-3.5 h-3.5" /> Erase
          </button>
        </div>

        {/* Tiny distribution strip */}
        <div className="w-full sm:w-56 h-2.5 rounded-full overflow-hidden flex" style={{ background: theme.subtleBg }}>
          {totalLogged > 0 &&
            MOOD_META.map((m) => {
              const pct = (counts[m.id] / totalLogged) * 100;
              if (pct === 0) return null;
              return <div key={m.id} style={{ width: `${pct}%`, background: m.color }} />;
            })}
        </div>
      </section>

      {/* 12-Month Mosaic */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {monthGrids.map((month) => (
          <section key={month.name} className="sunny-glass rounded-3xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-sm font-semibold" style={{ color: theme.textPrimary }}>
                {month.name}
              </h2>
              <span className="text-[11px] tabular-nums" style={{ color: theme.textMuted }}>
                {month.days.filter((d) => data.yearMoods[d.key]).length}/{month.days.length}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {month.days.map((d) => {
                const mood = data.yearMoods[d.key];
                const bg = moodColor(mood) || (theme.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(27,39,51,0.09)');
                const isToday = d.key === todayKey;
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setYearMood(d.key, brush === 'erase' ? null : brush)}
                    className="aspect-square rounded-full flex items-center justify-center text-[9px] font-medium cursor-pointer transition-transform hover:scale-125"
                    style={{
                      background: bg,
                      color: mood ? '#ffffff' : theme.textMuted,
                      outline: isToday ? `2px solid ${theme.accent}` : undefined,
                      outlineOffset: isToday ? '1px' : undefined,
                    }}
                    title={`${d.key}${mood ? ` · ${mood}` : ''}`}
                    aria-label={`${d.key} ${mood || 'empty'}`}
                  >
                    {d.day}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
