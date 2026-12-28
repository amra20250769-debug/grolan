import { motion } from 'framer-motion';
import { PlanItem } from '../../types/planner';
import { SkyThemeConfig } from '../../lib/skyTheme';

interface SummitTrailProps {
  plans: PlanItem[];
  theme: SkyThemeConfig;
  onSelectPlan?: (plan: PlanItem) => void;
}

const PEAK_COLORS = ['#3b82b6', '#58b878', '#e68c52', '#9c72cf', '#e06b8b'];

export function SummitTrail({ plans, theme, onSelectPlan }: SummitTrailProps) {
  const visible = plans.slice(0, 5);
  if (visible.length === 0) return null;

  return (
    <div className="sunny-glass rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-lg font-semibold" style={{ color: theme.textPrimary }}>
            Summit Trail
          </h2>
          <p className="text-xs" style={{ color: theme.textMuted }}>
            Each active goal raises a peak — flags climb higher as progress grows.
          </p>
        </div>
        <span className="text-xs font-medium tabular-nums" style={{ color: theme.textSecondary }}>
          {Math.round(visible.reduce((a, p) => a + p.progress, 0) / visible.length)}% average altitude
        </span>
      </div>

      <svg viewBox="0 0 880 185" className="w-full h-44 sm:h-48 overflow-visible" aria-label="Goals summit trail">
        {/* Soft horizon line */}
        <line x1="16" y1="154" x2="864" y2="154" stroke={theme.subtleBorder} strokeWidth="2" />

        {visible.map((plan, idx) => {
          const slot = 820 / visible.length;
          const cx = 30 + slot * idx + slot / 2;
          const peakHeight = 64 + (idx % 3) * 26;
          const topY = 154 - peakHeight;
          const halfW = Math.min(92, slot * 0.48);
          const color = PEAK_COLORS[idx % PEAK_COLORS.length];
          const pct = Math.max(0, Math.min(100, plan.progress)) / 100;
          const flagX = cx - halfW * 0.72 + halfW * 0.72 * pct;
          const flagY = 154 - peakHeight * pct;

          return (
            <g
              key={plan.id}
              onClick={() => onSelectPlan?.(plan)}
              className="cursor-pointer group"
            >
              {/* Mountain silhouette */}
              <path
                d={`M${cx - halfW} 154 L${cx} ${topY} L${cx + halfW} 154 Z`}
                fill={color}
                opacity={theme.isDark ? 0.42 : 0.28}
                className="transition-opacity group-hover:opacity-60"
              />
              {/* Snow cap */}
              <path
                d={`M${cx} ${topY} L${cx - halfW * 0.28} ${topY + peakHeight * 0.28} L${cx} ${topY + peakHeight * 0.22} L${cx + halfW * 0.28} ${topY + peakHeight * 0.28} Z`}
                fill="#ffffff"
                opacity={theme.isDark ? 0.72 : 0.85}
              />
              {/* Dashed ascent trail */}
              <line
                x1={cx - halfW * 0.72}
                y1="154"
                x2={cx}
                y2={topY}
                stroke={theme.isDark ? 'rgba(255,255,255,0.45)' : 'rgba(27,39,51,0.3)'}
                strokeWidth="1.5"
                strokeDasharray="3 4"
              />

              {/* Animated climbing flag */}
              <motion.g
                initial={false}
                animate={{ x: flagX, y: flagY }}
                transition={{ type: 'spring', stiffness: 120, damping: 16 }}
              >
                <line x1="0" y1="0" x2="0" y2="-22" stroke={theme.textPrimary} strokeWidth="1.8" />
                <path
                  d="M0 -22 L16 -17 L0 -12 Z"
                  fill={pct >= 1 ? '#f4c96b' : color}
                />
                <circle cx="0" cy="0" r="3.5" fill={color} stroke="#ffffff" strokeWidth="1.2" />
              </motion.g>

              {/* Caption */}
              <text
                x={cx}
                y="172"
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="600"
                fill={theme.textPrimary}
              >
                {plan.title.length > 18 ? `${plan.title.slice(0, 17)}…` : plan.title}
              </text>
              <text
                x={cx}
                y="184"
                textAnchor="middle"
                fontSize="10.5"
                fill={theme.textMuted}
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {plan.progress}%
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
