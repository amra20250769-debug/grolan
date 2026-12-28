import { useId } from 'react';
import { DotMatrix } from './DotMatrix';

interface TodaySoFarRingProps {
  waterPct: number;
  stepsPct: number;
  habitsPct: number;
  isDark?: boolean;
}

const RINGS = [
  { key: 'water', radius: 52, count: 44, color: '#2ea8e6' },
  { key: 'steps', radius: 43, count: 36, color: '#27c26c' },
  { key: 'habits', radius: 34, count: 28, color: '#f05f9a' },
] as const;

export function TodaySoFarRing({ waterPct, stepsPct, habitsPct, isDark = false }: TodaySoFarRingProps) {
  const id = useId();
  const clampedWater = Math.max(0, Math.min(100, Math.round(waterPct)));
  const clampedSteps = Math.max(0, Math.min(100, Math.round(stepsPct)));
  const clampedHabits = Math.max(0, Math.min(100, Math.round(habitsPct)));
  const overall = Math.round((clampedWater + clampedSteps + clampedHabits) / 3);
  const pctMap = { water: clampedWater, steps: clampedSteps, habits: clampedHabits };
  const ghost = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(20,22,26,0.12)';

  return (
    <div className="flex items-center gap-5">
      <div className="relative w-[124px] h-[124px] shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 124 124" className="w-full h-full" aria-label={`Today so far ${overall} percent`}>
          {RINGS.map((ring) => {
            const pct = pctMap[ring.key];
            const filledCount = Math.round((pct / 100) * ring.count);
            return (
              <g key={`${id}-${ring.key}`}>
                {Array.from({ length: ring.count }, (_, idx) => {
                  const angle = ((idx / ring.count) * 360 - 90) * (Math.PI / 180);
                  const x = 62 + Math.cos(angle) * ring.radius;
                  const y = 62 + Math.sin(angle) * ring.radius;
                  const active = idx < filledCount;
                  return (
                    <circle
                      key={idx}
                      cx={x}
                      cy={y}
                      r={2.45}
                      fill={active ? ring.color : ghost}
                      style={{ transition: 'fill 260ms ease' }}
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <DotMatrix
            value={overall}
            dotSize={3.1}
            gap={1.7}
            color={isDark ? '#f8fafc' : '#14161a'}
          />
        </div>
      </div>

      <div className="flex-1 space-y-2.5 text-[13px]">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2" style={{ color: isDark ? '#d8dfef' : '#586174' }}>
            <span className="w-2 h-3.5 rounded-full inline-block" style={{ background: '#2ea8e6' }} />
            Water
          </span>
          <span className="font-medium tabular-nums" style={{ color: isDark ? '#f8fafc' : '#181a20' }}>
            {clampedWater}%
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2" style={{ color: isDark ? '#d8dfef' : '#586174' }}>
            <span className="w-2 h-3.5 rounded-full inline-block" style={{ background: '#27c26c' }} />
            Steps
          </span>
          <span className="font-medium tabular-nums" style={{ color: isDark ? '#f8fafc' : '#181a20' }}>
            {clampedSteps}%
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2" style={{ color: isDark ? '#d8dfef' : '#586174' }}>
            <span className="w-2 h-3.5 rounded-full inline-block" style={{ background: '#f05f9a' }} />
            Habits
          </span>
          <span className="font-medium tabular-nums" style={{ color: isDark ? '#f8fafc' : '#181a20' }}>
            {clampedHabits}%
          </span>
        </div>
      </div>
    </div>
  );
}
