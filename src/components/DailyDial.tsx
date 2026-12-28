import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SkyThemeConfig } from '../lib/skyTheme';
import { CalendarEvent, PlannerTask } from '../types/planner';
import { SkyPhaseOrb, resolveTimePhase6 } from './illustrations/SkyPhaseOrb';
import { DotMatrix } from './ui/DotMatrix';

interface DailyDialProps {
  hour: number;
  onHourChange: (hour: number) => void;
  theme: SkyThemeConfig;
  tasks: PlannerTask[];
  events: CalendarEvent[];
}

const SIZE = 320;
const CENTER = SIZE / 2;
const RADIUS = 132;

const ARC_COLORS = ['#7c60f4', '#f87171', '#facc15', '#38bdf8', '#f472b6', '#67c8a5', '#fb923c'];

function hourToAngle(hour: number): number {
  // 00:00 at bottom (90°), 06:00 at left (180°), 12:00 at top (-90°), 18:00 at right (0°)
  return ((hour / 24) * 360 + 90) * (Math.PI / 180);
}

function pointOnCircle(angleRad: number, r: number = RADIUS) {
  return {
    x: CENTER + Math.cos(angleRad) * r,
    y: CENTER + Math.sin(angleRad) * r,
  };
}

function describeArc(startHour: number, duration: number, r: number): string {
  const safeDur = Math.max(0.35, Math.min(8, duration));
  const a0 = hourToAngle(startHour);
  const a1 = hourToAngle(startHour + safeDur);
  const p0 = pointOnCircle(a0, r);
  const p1 = pointOnCircle(a1, r);
  const large = safeDur > 12 ? 1 : 0;
  return `M ${p0.x} ${p0.y} A ${r} ${r} 0 ${large} 1 ${p1.x} ${p1.y}`;
}

function formatClock24(hour: number): string {
  const norm = ((hour % 24) + 24) % 24;
  const h = Math.floor(norm);
  const m = Math.round((norm - h) * 60) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function formatDelta(hoursDiff: number): string {
  const totalMins = Math.max(0, Math.round(hoursDiff * 60));
  if (totalMins < 60) return `${totalMins}m`;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function DailyDial({ hour, onHourChange, theme, tasks, events }: DailyDialProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const dragModeRef = useRef<'none' | 'dial' | 'scrub'>('none');
  const [dragging, setDragging] = useState(false);

  const phaseMeta = resolveTimePhase6(hour);
  const handlePos = pointOnCircle(hourToAngle(hour), RADIUS);

  const computeFromDial = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const dx = clientX - (rect.left + rect.width / 2);
      const dy = clientY - (rect.top + rect.height / 2);
      const deg = Math.atan2(dy, dx) * (180 / Math.PI);
      const shifted = (deg - 90 + 360) % 360;
      const rawHour = (shifted / 360) * 24;
      const snapped = Math.round(rawHour * 4) / 4;
      onHourChange(snapped >= 24 ? 0 : snapped);
    },
    [onHourChange]
  );

  const computeFromScrub = useCallback(
    (clientX: number) => {
      const el = scrubberRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const rawHour = ratio * 23.75;
      onHourChange(Math.round(rawHour * 4) / 4);
    },
    [onHourChange]
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (dragModeRef.current === 'dial') computeFromDial(e.clientX, e.clientY);
      else if (dragModeRef.current === 'scrub') computeFromScrub(e.clientX);
    };
    const onUp = () => {
      dragModeRef.current = 'none';
      setDragging(false);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [computeFromDial, computeFromScrub]);

  const scheduleBlocks = useMemo(() => {
    const merged = [
      ...events.map((ev) => ({
        id: `ev-${ev.id}`,
        title: ev.title,
        startHour: ev.startHour,
        duration: ev.durationHours,
      })),
      ...tasks.map((t) => ({
        id: `t-${t.id}`,
        title: t.title,
        startHour: t.hour,
        duration: t.duration || 0.75,
      })),
    ].sort((a, b) => a.startHour - b.startHour);

    return merged.map((item, idx) => ({
      ...item,
      color: ARC_COLORS[idx % ARC_COLORS.length],
    }));
  }, [events, tasks]);

  const { doingBlock, nextBlock } = useMemo(() => {
    const active = scheduleBlocks.find(
      (b) => hour >= b.startHour && hour < b.startHour + b.duration
    );
    const upcoming = scheduleBlocks.find((b) => b.startHour > hour);
    const first = active || scheduleBlocks[0] || null;
    const second = upcoming || scheduleBlocks.find((b) => b !== first) || null;
    return { doingBlock: first, nextBlock: second };
  }, [scheduleBlocks, hour]);

  const jumpToNow = () => {
    const now = new Date();
    onHourChange(now.getHours() + now.getMinutes() / 60);
  };

  const scrubPct = Math.max(2, Math.min(98, (hour / 24) * 100));

  return (
    <div className="relative flex flex-col h-full justify-between select-none">
      {/* Top row: Looking at + 6-phase badge + yellow Back to now pill */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[17px] font-normal tracking-tight shrink-0" style={{ color: theme.textPrimary }}>
            Looking at
          </span>
          <span
            className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap"
            style={{ background: phaseMeta.badgeColor, color: phaseMeta.badgeText }}
          >
            {phaseMeta.label}
          </span>
        </div>
        <button
          type="button"
          onClick={jumpToNow}
          className="px-3.5 py-1.5 rounded-full text-[12.5px] font-medium cursor-pointer transition-transform active:scale-95 whitespace-nowrap shrink-0"
          style={{
            background: '#ffe029',
            color: '#1b1b1d',
            boxShadow: '0 4px 12px -4px rgba(245, 198, 22, 0.55)',
          }}
        >
          Back to now
        </button>
      </div>

      {/* Center 6-Phase Sky Orb + Dotted Ring Track + Overlapping Doing/Next Pills */}
      <div className="relative flex items-center justify-center my-3 sm:my-4">
        <div className="relative w-[270px] sm:w-[310px] aspect-square flex items-center justify-center">
          {/* 6-Phase Time-of-Day Illustrated Orb */}
          <div className="pointer-events-none flex items-center justify-center">
            <SkyPhaseOrb hour={hour} size={220} className="w-[196px] h-[196px] sm:w-[224px] sm:h-[224px]" />
          </div>

          {/* Interactive SVG Ring & Draggable Handle */}
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="absolute inset-0 w-full h-full touch-none cursor-grab active:cursor-grabbing overflow-visible"
            onPointerDown={(e) => {
              e.preventDefault();
              dragModeRef.current = 'dial';
              setDragging(true);
              computeFromDial(e.clientX, e.clientY);
            }}
            role="slider"
            aria-label="24-hour daily sun dial"
            aria-valuemin={0}
            aria-valuemax={24}
            aria-valuenow={Math.round(hour * 10) / 10}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                e.preventDefault();
                onHourChange((hour + 0.5) % 24);
              } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                e.preventDefault();
                onHourChange((hour - 0.5 + 24) % 24);
              }
            }}
          >
            {/* Outer subtle dotted halo */}
            <circle
              cx={CENTER}
              cy={CENTER}
              r={RADIUS + 11}
              fill="none"
              stroke={theme.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(20, 22, 26, 0.09)'}
              strokeWidth="1.5"
              strokeDasharray="1.5 6"
              strokeLinecap="round"
            />
            {/* Main track circle */}
            <circle
              cx={CENTER}
              cy={CENTER}
              r={RADIUS}
              fill="none"
              stroke={theme.isDark ? 'rgba(255,255,255,0.16)' : 'rgba(130, 145, 175, 0.25)'}
              strokeWidth="4.5"
            />
            {/* Faint blue daylight upper guide arc */}
            <path
              d={describeArc(6.5, 5.5, RADIUS)}
              fill="none"
              stroke={theme.isDark ? 'rgba(120,165,255,0.35)' : 'rgba(147, 179, 240, 0.65)'}
              strokeWidth="4.5"
              strokeLinecap="round"
            />

            {/* Colored scheduled block arcs */}
            {scheduleBlocks.map((b) => (
              <path
                key={b.id}
                d={describeArc(b.startHour, b.duration, RADIUS)}
                fill="none"
                stroke={b.color}
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.92"
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onHourChange(b.startHour);
                }}
              />
            ))}

            {/* Draggable White Ring / Dark Outline Dial Knob */}
            <g transform={`translate(${handlePos.x}, ${handlePos.y})`}>
              <circle
                r={dragging ? 11.5 : 9.5}
                fill="#ffffff"
                stroke="#18181b"
                strokeWidth="3.5"
                style={{
                  filter: 'drop-shadow(0 3px 8px rgba(0,0,0,0.2))',
                  transition: 'r 120ms ease',
                }}
              />
            </g>
          </svg>
        </div>

        {/* Floating Doing Pill (bottom-left overlapping ring) */}
        <button
          type="button"
          onClick={() => doingBlock && onHourChange(doingBlock.startHour)}
          className="hidden sm:block absolute left-0 bottom-0 text-left px-4 py-2.5 rounded-[20px] max-w-[165px] cursor-pointer transition-transform hover:-translate-y-0.5"
          style={{
            background: theme.isDark ? 'rgba(26,34,58,0.88)' : 'rgba(255,255,255,0.92)',
            border: `1px solid ${theme.cardBorder}`,
            boxShadow: '0 14px 28px -14px rgba(32, 42, 68, 0.2)',
            backdropFilter: 'blur(14px)',
          }}
        >
          <p className="text-[11px] leading-tight" style={{ color: theme.textMuted }}>Doing</p>
          <p className="text-[14px] font-medium truncate mt-0.5" style={{ color: theme.textPrimary }}>
            {doingBlock ? doingBlock.title : 'Open block'}
          </p>
          <p className="text-[11px] tabular-nums mt-0.5" style={{ color: theme.textMuted }}>
            {doingBlock
              ? hour >= doingBlock.startHour && hour < doingBlock.startHour + doingBlock.duration
                ? `${formatDelta(doingBlock.startHour + doingBlock.duration - hour)} left`
                : `at ${formatClock24(doingBlock.startHour)}`
              : 'Free time'}
          </p>
        </button>

        {/* Floating Next Pill (bottom-right overlapping ring) */}
        <button
          type="button"
          onClick={() => nextBlock && onHourChange(nextBlock.startHour)}
          className="hidden sm:block absolute right-0 bottom-0 text-left px-4 py-2.5 rounded-[20px] max-w-[165px] cursor-pointer transition-transform hover:-translate-y-0.5"
          style={{
            background: theme.isDark ? 'rgba(26,34,58,0.88)' : 'rgba(255,255,255,0.92)',
            border: `1px solid ${theme.cardBorder}`,
            boxShadow: '0 14px 28px -14px rgba(32, 42, 68, 0.2)',
            backdropFilter: 'blur(14px)',
          }}
        >
          <p className="text-[11px] leading-tight" style={{ color: theme.textMuted }}>Next</p>
          <p className="text-[14px] font-medium truncate mt-0.5" style={{ color: theme.textPrimary }}>
            {nextBlock ? nextBlock.title : 'All clear'}
          </p>
          <p className="text-[11px] tabular-nums mt-0.5" style={{ color: theme.textMuted }}>
            {nextBlock
              ? nextBlock.startHour >= hour
                ? `in ${formatDelta(nextBlock.startHour - hour)}`
                : `at ${formatClock24(nextBlock.startHour)}`
              : 'Rest & unwind'}
          </p>
        </button>
      </div>

      {/* Bottom Readout: Big Dot-Matrix Clock + Full Gradient Horizontal Time Scrubber */}
      <div className="flex items-center gap-4 pt-1">
        <div className="shrink-0">
          <DotMatrix
            value={formatClock24(hour)}
            dotSize={3.6}
            gap={2}
            color={theme.isDark ? '#f8fafc' : '#18181b'}
          />
        </div>

        <div
          ref={scrubberRef}
          onPointerDown={(e) => {
            e.preventDefault();
            dragModeRef.current = 'scrub';
            setDragging(true);
            computeFromScrub(e.clientX);
          }}
          className="relative flex-1 h-11 rounded-[16px] cursor-ew-resize touch-none"
          style={{
            background:
              'linear-gradient(90deg, #5d4ca5 0%, #6d55ad 22%, #a8649e 42%, #ffcb47 58%, #f28e4b 76%, #7d4a9e 90%, #4d3c99 100%)',
            boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.16)',
          }}
          role="slider"
          aria-label="Scrub time of day"
          aria-valuemin={0}
          aria-valuemax={24}
          aria-valuenow={Math.round(hour * 10) / 10}
        >
          <span
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-[52px] rounded-full bg-white pointer-events-none"
            style={{
              left: `${scrubPct}%`,
              boxShadow: '0 4px 12px rgba(25, 25, 45, 0.28)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
