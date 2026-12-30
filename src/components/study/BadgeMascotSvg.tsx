import type { BadgeMascot, BadgeTier } from '../../lib/studyBadges';
import { TIER_COLORS } from '../../lib/studyBadges';

interface BadgeMascotSvgProps {
  mascot: BadgeMascot;
  color: string;
  tier?: BadgeTier;
  unlocked?: boolean;
  className?: string;
}

/**
 * Distinct colorful inline SVG mascot & emblem avatar for each Study Garden badge & reward chest.
 */
export function BadgeMascotSvg({
  mascot,
  color,
  tier = 'bronze',
  unlocked = true,
  className = 'w-11 h-11',
}: BadgeMascotSvgProps) {
  const ring = unlocked ? TIER_COLORS[tier] : '#94a3b8';
  const bg = unlocked ? `${color}22` : 'rgba(148,163,184,0.16)';

  return (
    <svg viewBox="0 0 64 64" className={`${className} shrink-0`} aria-hidden="true">
      {/* Outer rarity medallion */}
      <circle cx="32" cy="32" r="29" fill={bg} stroke={ring} strokeWidth={tier === 'mythic' ? 3.5 : 2.5} />
      {unlocked && (tier === 'platinum' || tier === 'mythic') && (
        <circle cx="32" cy="32" r="25" fill="none" stroke={ring} strokeWidth="1" strokeDasharray="3 3" opacity="0.65" />
      )}

      {/* Inner mascot illustration */}
      {mascot === 'sprout' && (
        <g>
          <ellipse cx="32" cy="48" rx="13" ry="5" fill="#854d0e" opacity="0.6" />
          <path d="M32 47 V28" stroke="#15803d" strokeWidth="4" strokeLinecap="round" />
          <path d="M32 34 C20 34 15 24 20 18 C27 18 32 25 32 34 Z" fill="#4ade80" stroke="#166534" strokeWidth="1.6" />
          <path d="M32 29 C44 29 49 19 44 13 C37 13 32 20 32 29 Z" fill="#22c55e" stroke="#166534" strokeWidth="1.6" />
          <circle cx="27" cy="24" r="1.4" fill="#14532d" />
          <circle cx="37" cy="20" r="1.4" fill="#14532d" />
        </g>
      )}

      {mascot === 'flame' && (
        <g>
          <path
            d="M32 10 C35 20 47 24 46 38 C45 48 39 52 32 52 C25 52 18 47 18 38 C18 28 24 24 26 18 C28 23 31 22 32 10 Z"
            fill={color}
          />
          <path
            d="M32 24 C36 30 40 34 39 42 C38 47 35 49 32 49 C28 49 25 46 25 41 C25 35 29 31 32 24 Z"
            fill="#fef08a"
          />
          <circle cx="29" cy="40" r="1.7" fill="#7c2d12" />
          <circle cx="35" cy="40" r="1.7" fill="#7c2d12" />
          <path d="M29.5 44 Q32 46.5 34.5 44" stroke="#7c2d12" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </g>
      )}

      {mascot === 'owl' && (
        <g>
          <ellipse cx="32" cy="36" rx="15" ry="17" fill={color} />
          <path d="M20 22 L17 13 L26 19 Z" fill={color} />
          <path d="M44 22 L47 13 L38 19 Z" fill={color} />
          <ellipse cx="32" cy="41" rx="9" ry="10" fill="#fef3c7" opacity="0.92" />
          <circle cx="26" cy="29" r="5.5" fill="#ffffff" />
          <circle cx="38" cy="29" r="5.5" fill="#ffffff" />
          <circle cx="26.5" cy="29" r="2.6" fill="#1e293b" />
          <circle cx="37.5" cy="29" r="2.6" fill="#1e293b" />
          <circle cx="27.3" cy="28" r="0.9" fill="#ffffff" />
          <circle cx="38.3" cy="28" r="0.9" fill="#ffffff" />
          <path d="M29 34 L35 34 L32 39 Z" fill="#f59e0b" />
        </g>
      )}

      {mascot === 'shield' && (
        <g>
          <path
            d="M32 12 L48 18 V32 C48 43 40 49 32 53 C24 49 16 43 16 32 V18 Z"
            fill={color}
            stroke="#ffffff"
            strokeWidth="2"
          />
          <path d="M25 32 L30 37 L40 26" stroke="#ffffff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {mascot === 'trophy' && (
        <g>
          <path d="M20 18 H44 V29 C44 37 38 41 32 41 C26 41 20 37 20 29 Z" fill={color} />
          <path d="M20 21 H14 C14 29 17 32 21 32" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <path d="M44 21 H50 C50 29 47 32 43 32" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <rect x="29" y="40" width="6" height="8" fill={color} />
          <rect x="22" y="47" width="20" height="5" rx="2.5" fill="#92400e" />
          <path d="M32 23 L33.8 27 L38 27.3 L34.8 30 L35.8 34 L32 31.8 L28.2 34 L29.2 30 L26 27.3 L30.2 27 Z" fill="#fef08a" />
        </g>
      )}

      {mascot === 'crown' && (
        <g>
          <path
            d="M14 44 L18 22 L27 31 L32 16 L37 31 L46 22 L50 44 Z"
            fill={color}
            stroke="#92400e"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect x="14" y="43" width="36" height="6" rx="3" fill="#f59e0b" />
          <circle cx="18" cy="20" r="2.6" fill="#fef08a" />
          <circle cx="32" cy="14" r="3" fill="#fef08a" />
          <circle cx="46" cy="20" r="2.6" fill="#fef08a" />
          <circle cx="32" cy="37" r="2.8" fill="#ffffff" opacity="0.85" />
        </g>
      )}

      {mascot === 'star' && (
        <g>
          <path
            d="M32 11 L37.8 24.2 L52 25.5 L41.2 35 L44.4 49 L32 41.6 L19.6 49 L22.8 35 L12 25.5 L26.2 24.2 Z"
            fill={color}
            stroke="#fef08a"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="28" cy="30" r="1.7" fill="#1e293b" />
          <circle cx="36" cy="30" r="1.7" fill="#1e293b" />
          <path d="M29 34 Q32 36.5 35 34" stroke="#1e293b" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </g>
      )}

      {mascot === 'rocket' && (
        <g>
          <path d="M32 11 C40 18 42 29 40 41 H24 C22 29 24 18 32 11 Z" fill={color} />
          <path d="M24 33 L16 42 L24 41 Z" fill="#f43f5e" />
          <path d="M40 33 L48 42 L40 41 Z" fill="#f43f5e" />
          <circle cx="32" cy="26" r="5" fill="#e0f2fe" stroke="#ffffff" strokeWidth="1.5" />
          <path d="M27 41 L32 53 L37 41 Z" fill="#fbbf24" />
        </g>
      )}

      {mascot === 'book' && (
        <g>
          <rect x="15" y="16" width="17" height="32" rx="3" fill={color} />
          <rect x="32" y="16" width="17" height="32" rx="3" fill="#fefce8" stroke={color} strokeWidth="2.5" />
          <line x1="36" y1="24" x2="45" y2="24" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <line x1="36" y1="30" x2="45" y2="30" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <line x1="36" y1="36" x2="42" y2="36" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <path d="M21 22 H26 V32 L23.5 29.5 L21 32 Z" fill="#fef08a" />
        </g>
      )}

      {mascot === 'crystal' && (
        <g>
          <polygon points="32,10 47,26 40,51 24,51 17,26" fill={color} />
          <polygon points="32,10 40,26 32,51 24,26" fill="#ffffff" opacity="0.28" />
          <polygon points="32,10 38,26 32,32 26,26" fill="#ffffff" opacity="0.52" />
        </g>
      )}

      {mascot === 'moon' && (
        <g>
          <path
            d="M39 14 A18 18 0 1 0 50 38 A14 14 0 1 1 39 14 Z"
            fill={color}
          />
          <circle cx="43" cy="22" r="2.2" fill="#fef08a" />
          <circle cx="48" cy="29" r="1.4" fill="#fef08a" />
          <circle cx="29" cy="34" r="1.6" fill="#1e293b" opacity="0.7" />
        </g>
      )}

      {mascot === 'sun' && (
        <g>
          {Array.from({ length: 8 }, (_, i) => {
            const ang = (i * 45 * Math.PI) / 180;
            const x1 = 32 + Math.cos(ang) * 16;
            const y1 = 32 + Math.sin(ang) * 16;
            const x2 = 32 + Math.cos(ang) * 22;
            const y2 = 32 + Math.sin(ang) * 22;
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="3.5" strokeLinecap="round" />;
          })}
          <circle cx="32" cy="32" r="12.5" fill="#fde047" stroke={color} strokeWidth="2" />
          <circle cx="28" cy="31" r="1.6" fill="#78350f" />
          <circle cx="36" cy="31" r="1.6" fill="#78350f" />
          <path d="M28.5 35.5 Q32 38.5 35.5 35.5" stroke="#78350f" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </g>
      )}

      {mascot === 'lotus' && (
        <g>
          <path d="M32 16 C38 24 38 36 32 45 C26 36 26 24 32 16 Z" fill={color} />
          <path d="M32 44 C20 40 16 30 20 22 C26 26 30 34 32 44 Z" fill={color} opacity="0.82" />
          <path d="M32 44 C44 40 48 30 44 22 C38 26 34 34 32 44 Z" fill={color} opacity="0.82" />
          <path d="M32 45 C17 47 12 40 14 33 C22 34 28 38 32 45 Z" fill="#fbcfe8" />
          <path d="M32 45 C47 47 52 40 50 33 C42 34 36 38 32 45 Z" fill="#fbcfe8" />
        </g>
      )}

      {mascot === 'compass' && (
        <g>
          <circle cx="32" cy="32" r="17" fill="#ffffff" stroke={color} strokeWidth="3.5" />
          <polygon points="32,17 37,32 32,35 27,32" fill="#ef4444" />
          <polygon points="32,47 37,32 32,29 27,32" fill={color} />
          <circle cx="32" cy="32" r="2.5" fill="#1e293b" />
        </g>
      )}

      {mascot === 'lightning' && (
        <g>
          <polygon
            points="35,10 17,34 30,34 27,54 47,27 33,27"
            fill={color}
            stroke="#fef08a"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </g>
      )}

      {mascot === 'gem' && (
        <g>
          <polygon points="20,18 44,18 52,29 32,50 12,29" fill={color} />
          <polygon points="20,18 32,29 12,29" fill="#ffffff" opacity="0.35" />
          <polygon points="44,18 32,29 52,29" fill="#000000" opacity="0.14" />
          <polygon points="24,18 40,18 32,29" fill="#ffffff" opacity="0.52" />
        </g>
      )}
    </svg>
  );
}
