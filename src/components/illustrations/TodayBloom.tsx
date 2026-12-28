import { motion } from 'framer-motion';
import { SkyThemeConfig } from '../../lib/skyTheme';

interface TodayBloomProps {
  habitsPct: number; // 0..1
  waterPct: number; // 0..1
  studyPct: number; // 0..1
  theme: SkyThemeConfig;
}

export function TodayBloom({ habitsPct, waterPct, studyPct, theme }: TodayBloomProps) {
  const h = Math.max(0.08, Math.min(1, habitsPct));
  const w = Math.max(0.08, Math.min(1, waterPct));
  const s = Math.max(0.08, Math.min(1, studyPct));
  const overall = Math.round(((Math.min(1, habitsPct) + Math.min(1, waterPct) + Math.min(1, studyPct)) / 3) * 100);

  const petals = [
    { label: 'Habits', pct: Math.round(Math.min(1, habitsPct) * 100), scale: 0.35 + h * 0.65, angle: -90, color: '#ef7b9c' },
    { label: 'Water', pct: Math.round(Math.min(1, waterPct) * 100), scale: 0.35 + w * 0.65, angle: 30, color: '#45a8d4' },
    { label: 'Study', pct: Math.round(Math.min(1, studyPct) * 100), scale: 0.35 + s * 0.65, angle: 150, color: '#58b878' },
  ];

  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 180 180" className="w-36 h-36 shrink-0" aria-label={`Today bloom ${overall}%`}>
        {/* Soft halo guide rings */}
        <circle cx="90" cy="90" r="76" fill="none" stroke={theme.subtleBorder} strokeWidth="1" strokeDasharray="4 4" />
        <circle cx="90" cy="90" r="52" fill="none" stroke={theme.subtleBorder} strokeWidth="1" />

        {/* Back decorative leaves */}
        {[ -30, 90, 210 ].map((deg) => (
          <ellipse
            key={deg}
            cx="90"
            cy="52"
            rx="16"
            ry="26"
            fill={theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(25,55,85,0.05)'}
            transform={`rotate(${deg} 90 90)`}
          />
        ))}

        {/* 3 animated petals */}
        {petals.map((petal) => (
          <motion.g
            key={petal.label}
            initial={false}
            animate={{ scale: petal.scale }}
            transition={{ type: 'spring', stiffness: 180, damping: 18 }}
            style={{ transformOrigin: '90px 90px' }}
          >
            <g transform={`rotate(${petal.angle + 90} 90 90)`}>
              <path
                d="M90 90 C60 66 56 26 90 12 C124 26 120 66 90 90 Z"
                fill={petal.color}
                opacity={0.86}
              />
              <path
                d="M90 86 C76 66 76 38 90 22"
                fill="none"
                stroke="rgba(255,255,255,0.42)"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          </motion.g>
        ))}

        {/* Center core with score */}
        <circle cx="90" cy="90" r="24" fill={theme.isDark ? '#1d2642' : '#fffdf7'} stroke={theme.cardBorder} strokeWidth="2.5" />
        <text
          x="90"
          y="94"
          textAnchor="middle"
          fontSize="15"
          fontWeight="700"
          fill={theme.textPrimary}
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {overall}%
        </text>
      </svg>

      <div className="flex-1 space-y-2.5 min-w-0">
        {petals.map((p) => (
          <div key={p.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-medium" style={{ color: theme.textSecondary }}>
                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: p.color }} />
                {p.label}
              </span>
              <span className="font-semibold tabular-nums" style={{ color: theme.textPrimary }}>
                {p.pct}%
              </span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: theme.subtleBg }}>
              <motion.div
                className="h-full rounded-full"
                initial={false}
                animate={{ width: `${p.pct}%` }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                style={{ background: p.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
