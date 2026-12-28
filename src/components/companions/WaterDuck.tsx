import { useState } from 'react';
import { motion } from 'framer-motion';
import { SkyThemeConfig } from '../../lib/skyTheme';

interface WaterDuckProps {
  glasses: number;
  goal: number;
  onDrink: () => void;
  onUndo: () => void;
  theme: SkyThemeConfig;
  compact?: boolean;
}

export function WaterDuck({ glasses, goal, onDrink, onUndo, theme, compact = false }: WaterDuckProps) {
  const [hopCount, setHopCount] = useState(0);
  const pct = Math.min(100, Math.round((glasses / Math.max(1, goal)) * 100));
  const waterLevel = 128 - (pct / 100) * 68; // rises from y=128 to y=60

  const handleDrink = () => {
    setHopCount((c) => c + 1);
    onDrink();
  };

  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={handleDrink}
        className={`relative group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 rounded-3xl transition-transform active:scale-95 ${
          compact ? 'w-32 h-32' : 'w-44 h-44'
        }`}
        aria-label="Add one glass of water"
        title="Click to log a glass of water"
      >
        <svg viewBox="0 0 160 150" className="w-full h-full overflow-visible">
          <defs>
            <clipPath id={`pond-clip-${compact ? 'c' : 'f'}`}>
              <rect x="16" y="34" width="128" height="96" rx="28" />
            </clipPath>
            <linearGradient id="pond-water" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#6dc3ec" />
              <stop offset="100%" stopColor="#2e8ec7" />
            </linearGradient>
          </defs>

          {/* Glass vessel */}
          <rect
            x="16"
            y="34"
            width="128"
            height="96"
            rx="28"
            fill={theme.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.58)'}
            stroke={theme.isDark ? 'rgba(255,255,255,0.2)' : 'rgba(46,142,199,0.28)'}
            strokeWidth="2.5"
          />

          {/* Rising water level */}
          <g clipPath={`url(#pond-clip-${compact ? 'c' : 'f'})`}>
            <motion.rect
              x="12"
              width="136"
              height="110"
              fill="url(#pond-water)"
              animate={{ y: waterLevel }}
              transition={{ type: 'spring', stiffness: 120, damping: 16 }}
              opacity="0.88"
            />
            {/* Gentle wave highlight */}
            <motion.path
              d="M12 0 Q44 -8 78 0 T148 0 V18 H12 Z"
              fill="#a8e2fa"
              opacity="0.6"
              animate={{ y: waterLevel - 2 }}
              transition={{ type: 'spring', stiffness: 120, damping: 16 }}
            />
            {/* Rising subtle bubbles */}
            <circle cx="44" cy="116" r="2.5" fill="#dff6ff" opacity="0.65" className="animate-bob" />
            <circle cx="118" cy="108" r="2" fill="#dff6ff" opacity="0.6" className="animate-bob" style={{ animationDelay: '0.8s' }} />
            <circle cx="62" cy="120" r="1.8" fill="#dff6ff" opacity="0.55" className="animate-bob" style={{ animationDelay: '1.4s' }} />
          </g>

          {/* Cute floating lily pad */}
          <motion.g
            animate={{ y: waterLevel - 3, rotate: [-2, 2, -2] }}
            transition={{ y: { type: 'spring', stiffness: 120, damping: 16 }, rotate: { repeat: Infinity, duration: 4, ease: 'easeInOut' } }}
            style={{ transformOrigin: '38px 0px' }}
          >
            <path d="M24 0 A14 6 0 1 0 50 -2 L38 0 Z" fill="#63bf7a" stroke="#459659" strokeWidth="1" />
          </motion.g>

          {/* Hopping & Bobbing Duck Companion */}
          <motion.g
            key={hopCount}
            initial={hopCount > 0 ? { y: waterLevel - 56, rotate: -10 } : false}
            animate={{ y: waterLevel - 34, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 12 }}
          >
            <g className="animate-bob" style={{ animationDuration: '2.8s' }}>
              {/* Body */}
              <ellipse cx="80" cy="24" rx="22" ry="15" fill="#ffd95a" stroke="#d99a1e" strokeWidth="1.5" />
              {/* Wing */}
              <path d="M68 24 Q80 18 90 26 Q80 33 68 24" fill="#f5c034" />
              {/* Head */}
              <circle cx="94" cy="10" r="12" fill="#ffd95a" stroke="#d99a1e" strokeWidth="1.5" />
              {/* Beak */}
              <ellipse cx="106" cy="11" rx="7" ry="4" fill="#f08232" />
              {/* Blinking eye */}
              <g className="animate-blink" style={{ transformOrigin: '97px 7.5px' }}>
                <circle cx="97" cy="7.5" r="2.2" fill="#2e241b" />
                <circle cx="97.8" cy="6.7" r="0.8" fill="#ffffff" />
              </g>
              {/* Cheek */}
              <circle cx="90" cy="13" r="3" fill="#f48b63" opacity="0.48" />
            </g>
          </motion.g>

          {/* Expanding splash ripple & droplets on click */}
          {hopCount > 0 && (
            <motion.g key={`splash-${hopCount}`}>
              <motion.ellipse
                cx="80"
                cy={waterLevel + 1}
                initial={{ rx: 8, ry: 2.5, opacity: 0.85 }}
                animate={{ rx: 46, ry: 9, opacity: 0 }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
                fill="none"
                stroke="#ffffff"
                strokeWidth="2"
              />
              <motion.g
                initial={{ opacity: 0.95, y: waterLevel - 4 }}
                animate={{ opacity: 0, y: waterLevel - 28 }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
              >
                <circle cx="52" cy="0" r="3.5" fill="#7ecdf2" />
                <circle cx="112" cy="-2" r="3" fill="#7ecdf2" />
                <circle cx="64" cy="-8" r="2.5" fill="#bfe9fb" />
              </motion.g>
            </motion.g>
          )}
        </svg>
      </button>

      <div className="flex items-center gap-3 mt-1">
        <button
          type="button"
          onClick={onUndo}
          disabled={glasses <= 0}
          className="px-2.5 py-1 rounded-lg text-xs font-medium sunny-glass-subtle disabled:opacity-35 cursor-pointer transition-opacity"
          style={{ color: theme.textSecondary }}
        >
          -1
        </button>
        <div className="text-center">
          <span className="font-mono tabular-nums text-base font-semibold" style={{ color: theme.textPrimary }}>
            {glasses}/{goal}
          </span>
          <span className="text-xs ml-1" style={{ color: theme.textMuted }}>
            cups
          </span>
        </div>
        <button
          type="button"
          onClick={handleDrink}
          className="px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-transform active:scale-95"
          style={{ background: theme.accent, color: theme.accentText }}
        >
          +1 cup
        </button>
      </div>
    </div>
  );
}
