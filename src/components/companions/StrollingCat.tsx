import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SkyThemeConfig } from '../../lib/skyTheme';

interface StrollingCatProps {
  theme: SkyThemeConfig;
}

export function StrollingCat({ theme }: StrollingCatProps) {
  const [purring, setPurring] = useState(false);

  const fur = theme.isDark ? '#d8c3a5' : '#4a3d38';
  const accent = theme.isDark ? '#f4c96b' : '#cf7f5a';

  return (
    <div className="relative h-10 w-full overflow-hidden pointer-events-none select-none mt-2" aria-hidden="true">
      <div className="animate-cat-stroll inline-block pointer-events-auto">
        <button
          type="button"
          onClick={() => {
            setPurring(true);
            window.setTimeout(() => setPurring(false), 1600);
          }}
          className="relative cursor-pointer focus:outline-none"
          title="Say hi to the strolling cat"
        >
          <AnimatePresence>
            {purring && (
              <motion.span
                initial={{ opacity: 0, y: 4, scale: 0.85 }}
                animate={{ opacity: 1, y: -12, scale: 1 }}
                exit={{ opacity: 0, y: -20 }}
                className="absolute -top-3 left-1/2 -translate-x-1/2 text-[11px] font-medium whitespace-nowrap px-2 py-0.5 rounded-full sunny-glass"
                style={{ color: theme.textPrimary }}
              >
                purr… ♥
              </motion.span>
            )}
          </AnimatePresence>

          <svg width="58" height="38" viewBox="0 0 58 38" fill="none">
            {/* Swaying tail */}
            <path
              d="M12 21 Q3 12 8 6"
              stroke={fur}
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
              className="animate-swing"
              style={{ transformOrigin: '12px 21px', animationDuration: '1.8s' }}
            />
            {/* Body */}
            <ellipse cx="26" cy="23" rx="14" ry="8" fill={fur} />
            {/* Collar */}
            <rect x="34" y="17" width="3.5" height="6" rx="1.5" fill={accent} />
            {/* Alternating stepping legs */}
            <rect x="16" y="28" width="3.6" height="7" rx="1.8" fill={fur} className="animate-step-a" />
            <rect x="23" y="28" width="3.6" height="7" rx="1.8" fill={fur} className="animate-step-b" />
            <rect x="30" y="28" width="3.6" height="7" rx="1.8" fill={fur} className="animate-step-a" />
            {/* Head */}
            <circle cx="41" cy="14.5" r="8.5" fill={fur} />
            {/* Ears */}
            <path d="M35 8.5 L36 1.5 L41 6.5 Z" fill={fur} />
            <path d="M41 6.5 L46 1.5 L47 8.5 Z" fill={fur} />
            {/* Blinking Eyes */}
            <g className="animate-blink" style={{ transformOrigin: '44px 14px' }}>
              <circle cx="43" cy="14" r="1.4" fill={theme.isDark ? '#1a2038' : '#fefae0'} />
              <circle cx="46.8" cy="14" r="1.4" fill={theme.isDark ? '#1a2038' : '#fefae0'} />
            </g>
          </svg>
        </button>
      </div>
    </div>
  );
}
