import { motion, AnimatePresence } from 'framer-motion';
import { SkyThemeConfig } from '../../lib/skyTheme';

interface SavingsJarProps {
  total: number;
  goal: number;
  coinBurstKey: number;
  theme: SkyThemeConfig;
}

export function SavingsJar({ total, goal, coinBurstKey, theme }: SavingsJarProps) {
  const safeGoal = Math.max(1, goal);
  const pct = Math.max(0, Math.min(1, total / safeGoal));
  const fillHeight = Math.round(pct * 114);
  const fillY = 166 - fillHeight;

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg viewBox="0 0 180 190" className="w-40 h-44" aria-label={`Savings jar ${Math.round(pct * 100)}% full`}>
        <defs>
          <clipPath id="grolan-jar-clip">
            <rect x="38" y="48" width="104" height="118" rx="22" />
          </clipPath>
          <linearGradient id="grolan-gold-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffe17d" />
            <stop offset="55%" stopColor="#f4b942" />
            <stop offset="100%" stopColor="#d99126" />
          </linearGradient>
        </defs>

        {/* Lid */}
        <rect x="52" y="20" width="76" height="16" rx="6" fill={theme.isDark ? '#b5c4df' : '#9c8c7b'} />
        <rect x="58" y="36" width="64" height="12" rx="4" fill={theme.isDark ? '#8c9ec2' : '#bfb09f'} />

        {/* Jar body background */}
        <rect
          x="38"
          y="48"
          width="104"
          height="118"
          rx="22"
          fill={theme.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.68)'}
          stroke={theme.isDark ? 'rgba(255,255,255,0.28)' : 'rgba(130,115,96,0.34)'}
          strokeWidth="3"
        />

        {/* Rising golden liquid */}
        <g clipPath="url(#grolan-jar-clip)">
          <motion.rect
            x="38"
            width="104"
            initial={false}
            animate={{ y: fillY, height: fillHeight + 8 }}
            transition={{ type: 'spring', stiffness: 110, damping: 18 }}
            fill="url(#grolan-gold-fill)"
          />
          {pct > 0.05 && (
            <motion.ellipse
              cx="90"
              initial={false}
              animate={{ cy: fillY }}
              transition={{ type: 'spring', stiffness: 110, damping: 18 }}
              rx="52"
              ry="5"
              fill="#fff3b0"
              opacity={0.75}
            />
          )}
          {/* Subtle resting coin silhouettes */}
          {pct > 0.12 && (
            <g fill="#f7cf62" stroke="#c8861e" strokeWidth="1.2" opacity={0.9}>
              <circle cx="66" cy="154" r="9" />
              <circle cx="94" cy="156" r="10" />
              <circle cx="118" cy="153" r="8" />
            </g>
          )}
        </g>

        {/* Glass shine */}
        <path
          d="M52 64 L52 146"
          stroke="rgba(255,255,255,0.62)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle cx="52" cy="156" r="2.5" fill="rgba(255,255,255,0.55)" />

        {/* Falling coin burst when deposit added */}
        <AnimatePresence>
          {coinBurstKey > 0 && (
            <g key={coinBurstKey}>
              {[-18, 0, 18].map((dx, i) => (
                <motion.g
                  key={i}
                  initial={{ y: -8, x: 90 + dx, opacity: 1, scale: 0.9 }}
                  animate={{ y: Math.min(fillY - 4, 138), x: 90 + dx * 0.6, opacity: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.85, delay: i * 0.09, ease: [0.3, 0.7, 0.4, 1] }}
                >
                  <circle r="8" fill="#ffd95a" stroke="#c78316" strokeWidth="1.5" />
                  <text y="3.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#8f5800">$</text>
                </motion.g>
              ))}
            </g>
          )}
        </AnimatePresence>

        {/* Percentage readout */}
        <text
          x="90"
          y="112"
          textAnchor="middle"
          fontSize="18"
          fontWeight="700"
          fill={pct > 0.48 ? '#472d00' : theme.textPrimary}
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {Math.round(pct * 100)}%
        </text>
      </svg>

      <div className="text-center mt-1">
        <div className="font-display text-xl font-semibold tabular-nums" style={{ color: theme.textPrimary }}>
          ${total.toLocaleString(undefined, { maximumFractionDigits: 2 })}
        </div>
        <div className="text-xs tabular-nums" style={{ color: theme.textMuted }}>
          of ${safeGoal.toLocaleString()} goal
        </div>
      </div>
    </div>
  );
}
