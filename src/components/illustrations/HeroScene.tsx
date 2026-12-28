import { motion } from 'framer-motion';
import { SceneKind } from '../../types/planner';
import { SkyPhase } from '../../lib/skyTheme';

export const SCENE_OPTIONS: { id: SceneKind; label: string }[] = [
  { id: 'mountain', label: 'Mountains' },
  { id: 'ocean', label: 'Ocean' },
  { id: 'forest', label: 'Forest' },
  { id: 'space', label: 'Space' },
  { id: 'city', label: 'City' },
  { id: 'blossom', label: 'Blossom' },
];

interface HeroSceneProps {
  scene: SceneKind;
  skyPhase: SkyPhase;
  progress: number; // 0..1
  displayName: string;
  word: string;
  subtitle?: string;
  onSceneChange?: (scene: SceneKind) => void;
}

const SCENE_GRADIENTS: Record<SceneKind, { light: string; dark: string }> = {
  mountain: {
    light: 'linear-gradient(125deg, #b8daf5 0%, #e7f2fc 52%, #fcefd2 100%)',
    dark: 'linear-gradient(125deg, #1b284d 0%, #2a3a66 55%, #4a3f68 100%)',
  },
  ocean: {
    light: 'linear-gradient(125deg, #8fd3e8 0%, #c8eff7 52%, #fbecc9 100%)',
    dark: 'linear-gradient(125deg, #102a45 0%, #194766 56%, #2a5f7a 100%)',
  },
  forest: {
    light: 'linear-gradient(125deg, #a8dab5 0%, #dff4d9 52%, #f8f0c8 100%)',
    dark: 'linear-gradient(125deg, #152b27 0%, #21453a 56%, #2f5443 100%)',
  },
  space: {
    light: 'linear-gradient(125deg, #222652 0%, #3d3573 54%, #6a4d8f 100%)',
    dark: 'linear-gradient(125deg, #0d1229 0%, #1e214d 54%, #3c2f66 100%)',
  },
  city: {
    light: 'linear-gradient(125deg, #f8c6c9 0%, #fde2c4 54%, #cbe2fa 100%)',
    dark: 'linear-gradient(125deg, #1c1e38 0%, #382e54 54%, #5e3c5c 100%)',
  },
  blossom: {
    light: 'linear-gradient(125deg, #fbd1de 0%, #fde7ee 52%, #f8f2d8 100%)',
    dark: 'linear-gradient(125deg, #2f1f36 0%, #4d2e4c 54%, #6c3e58 100%)',
  },
};

export function HeroScene({
  scene,
  skyPhase,
  progress,
  displayName,
  word,
  subtitle,
  onSceneChange,
}: HeroSceneProps) {
  const isNight = skyPhase === 'night' || skyPhase === 'twilight' || scene === 'space';
  const clamped = Math.max(0, Math.min(1, progress));
  const bg = isNight ? SCENE_GRADIENTS[scene].dark : SCENE_GRADIENTS[scene].light;

  // Climber coordinates along gentle ascending curve (percentage space mapped into SVG 960x190)
  const cx = 560 + clamped * 290;
  const cy = 148 - Math.pow(clamped, 0.85) * 92;

  return (
    <section
      className="relative rounded-3xl overflow-hidden border transition-all duration-700"
      style={{
        background: bg,
        borderColor: isNight ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.72)',
        boxShadow: isNight
          ? '0 22px 50px -24px rgba(5,10,28,0.55)'
          : '0 20px 44px -26px rgba(34,70,108,0.22)',
      }}
    >
      {/* Decorative SVG scene */}
      <svg
        viewBox="0 0 960 190"
        className="absolute inset-0 w-full h-full pointer-events-none select-none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {/* Stars when dark or space */}
        {isNight && (
          <g fill="#fff8d6">
            {[
              [80, 32, 1.8],
              [160, 56, 1.2],
              [290, 28, 2],
              [420, 44, 1.4],
              [510, 22, 1.8],
              [620, 38, 1.5],
              [720, 24, 2.1],
              [810, 48, 1.3],
              [890, 30, 1.8],
            ].map(([x, y, r], i) => (
              <circle key={i} cx={x} cy={y} r={r} opacity={0.45 + (i % 3) * 0.22} />
            ))}
          </g>
        )}

        {/* Drifting sun/moon & soft clouds */}
        {scene !== 'space' && (
          <g>
            <circle
              cx={isNight ? 780 : 815}
              cy={50}
              r={isNight ? 20 : 28}
              fill={isNight ? '#f8eec2' : '#ffd86b'}
              opacity={isNight ? 0.92 : 0.85}
            />
            {isNight && <circle cx={788} cy={44} r={16} fill="#1f2c52" opacity={0.85} />}
            <g className="animate-bob" opacity={isNight ? 0.22 : 0.72} fill="#ffffff">
              <ellipse cx="470" cy="48" rx="40" ry="12" />
              <circle cx="452" cy="42" r="14" />
              <circle cx="480" cy="40" r="16" />
              <ellipse cx="670" cy="36" rx="34" ry="10" />
              <circle cx="658" cy="32" r="12" />
              <circle cx="680" cy="30" r="13" />
            </g>
          </g>
        )}

        {/* Scene-specific landscape */}
        {scene === 'mountain' && (
          <g>
            <path
              d="M0 190 L220 118 L390 158 L590 88 L760 128 L875 46 L960 105 L960 190 Z"
              fill={isNight ? '#283963' : '#8fb7d9'}
              opacity={0.7}
            />
            <path
              d="M470 190 L610 126 L755 152 L855 56 L960 122 L960 190 Z"
              fill={isNight ? '#1b2747' : '#5e92bd'}
            />
            {/* Snow cap */}
            <path d="M855 56 L826 94 L844 88 L855 99 L868 88 L886 96 Z" fill="#f7fbff" opacity={0.92} />
            {/* Trail path */}
            <path
              d="M560 148 Q690 132 760 105 T850 56"
              fill="none"
              stroke="rgba(255,255,255,0.65)"
              strokeWidth="2.5"
              strokeDasharray="5 6"
              strokeLinecap="round"
            />
            {/* Summit flag */}
            <line x1="855" y1="56" x2="855" y2="26" stroke={isNight ? '#f4c96b' : '#d65d4f'} strokeWidth="2.5" />
            <path d="M855 26 L882 34 L855 42 Z" fill={isNight ? '#f4c96b' : '#ef6c57'} />
          </g>
        )}

        {scene === 'ocean' && (
          <g>
            <path
              d="M0 132 Q120 118 240 132 T480 132 T720 132 T960 132 L960 190 L0 190 Z"
              fill={isNight ? '#1c4d70' : '#4fa9c9'}
              opacity={0.68}
            />
            <path
              d="M0 152 Q160 138 320 152 T640 152 T960 152 L960 190 L0 190 Z"
              fill={isNight ? '#123854' : '#2d88ad'}
            />
            {/* Little sailboat */}
            <g transform="translate(765 110)" className="animate-bob">
              <path d="M0 18 L46 18 L38 28 L8 28 Z" fill="#e07a5f" />
              <line x1="22" y1="18" x2="22" y2="-8" stroke="#5b3d2c" strokeWidth="2.5" />
              <path d="M24 -6 L42 14 L24 14 Z" fill="#fffaf0" />
            </g>
            <path
              d="M560 148 Q710 120 850 56"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="2"
              strokeDasharray="5 6"
            />
          </g>
        )}

        {scene === 'forest' && (
          <g>
            <path
              d="M0 165 Q280 128 540 158 T960 132 L960 190 L0 190 Z"
              fill={isNight ? '#1a3a2f' : '#73b37a'}
            />
            <path
              d="M460 190 Q700 138 960 112 L960 190 Z"
              fill={isNight ? '#122920' : '#4e915b'}
            />
            {[620, 695, 775, 845, 905].map((x, idx) => {
              const h = 36 + (idx % 3) * 14;
              const y = 148 - idx * 6;
              return (
                <g key={x} transform={`translate(${x} ${y})`}>
                  <rect x="-3" y="0" width="6" height="18" fill="#6d4c33" />
                  <path d={`M0 ${-h} L-18 4 L18 4 Z`} fill={isNight ? '#2c614c' : '#3d8252'} />
                  <path d={`M0 ${-h - 10} L-13 -12 L13 -12 Z`} fill={isNight ? '#3d7d63' : '#58a368'} />
                </g>
              );
            })}
            <path
              d="M560 148 Q710 122 850 56"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="2"
              strokeDasharray="5 6"
            />
          </g>
        )}

        {scene === 'space' && (
          <g>
            <circle cx="835" cy="70" r="34" fill="#d9a8ff" opacity={0.35} />
            <circle cx="835" cy="70" r="24" fill="#e5c5ff" />
            <ellipse cx="835" cy="70" rx="46" ry="10" fill="none" stroke="#ffd88c" strokeWidth="3" transform="rotate(-18 835 70)" />
            <path d="M0 190 Q280 140 580 162 T960 126 L960 190 Z" fill="#232347" />
            <path
              d="M560 148 Q700 105 850 56"
              fill="none"
              stroke="rgba(255,220,140,0.6)"
              strokeWidth="2"
              strokeDasharray="5 6"
            />
          </g>
        )}

        {scene === 'city' && (
          <g>
            {[
              [560, 126, 36, 64],
              [604, 102, 42, 88],
              [654, 118, 34, 72],
              [696, 86, 48, 104],
              [752, 106, 40, 84],
              [800, 74, 46, 116],
              [854, 98, 42, 92],
              [904, 116, 44, 74],
            ].map(([x, y, w, h], idx) => (
              <g key={idx}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="4"
                  fill={isNight ? (idx % 2 ? '#29294d' : '#333159') : idx % 2 ? '#8ca6c9' : '#a9bdd9'}
                />
                <rect x={x + 8} y={y + 12} width="6" height="8" rx="1" fill="#ffe79e" opacity={isNight ? 0.85 : 0.65} />
                <rect x={x + w - 14} y={y + 22} width="6" height="8" rx="1" fill="#ffe79e" opacity={isNight ? 0.75 : 0.5} />
              </g>
            ))}
            <path
              d="M560 148 Q710 112 850 56"
              fill="none"
              stroke="rgba(255,255,255,0.5)"
              strokeWidth="2"
              strokeDasharray="5 6"
            />
          </g>
        )}

        {scene === 'blossom' && (
          <g>
            <path
              d="M0 160 Q280 124 580 156 T960 120 L960 190 L0 190 Z"
              fill={isNight ? '#4f2c4a' : '#f4b6c9'}
              opacity={0.75}
            />
            <path
              d="M520 190 Q740 128 960 108 L960 190 Z"
              fill={isNight ? '#3a2038' : '#e68fb0'}
            />
            {/* Floating sakura petals */}
            {[
              [520, 42],
              [605, 68],
              [690, 36],
              [760, 82],
              [840, 46],
              [910, 74],
            ].map(([x, y], idx) => (
              <ellipse
                key={idx}
                cx={x}
                cy={y}
                rx="5"
                ry="3"
                fill="#ffe3ee"
                transform={`rotate(${idx * 32} ${x} ${y})`}
                opacity={0.85}
                className="animate-bob"
              />
            ))}
            <path
              d="M560 148 Q710 122 850 56"
              fill="none"
              stroke="rgba(255,255,255,0.6)"
              strokeWidth="2.5"
              strokeDasharray="5 6"
            />
          </g>
        )}

        {/* Cute climbing avatar along the trail */}
        <motion.g
          animate={{ x: cx - 560, y: cy - 148 }}
          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
          transform="translate(560 148)"
        >
          {/* Glow ring */}
          <circle cx="0" cy="-14" r="18" fill={isNight ? 'rgba(244,201,107,0.22)' : 'rgba(255,255,255,0.45)'} />
          {/* Little sprout body */}
          <ellipse cx="0" cy="-12" rx="11" ry="12" fill="#2f8d9c" />
          <ellipse cx="0" cy="-10" rx="8" ry="8" fill="#5cc2cf" />
          {/* Leaf tuft */}
          <path d="M0 -24 C-6 -32 -12 -28 -5 -22 Z" fill="#63cf82" />
          <path d="M0 -24 C6 -33 12 -27 5 -22 Z" fill="#7be097" />
          {/* Smiling eyes */}
          <circle cx="-3.5" cy="-13" r="1.5" fill="#182230" />
          <circle cx="3.5" cy="-13" r="1.5" fill="#182230" />
          <path d="M-3 -8.5 Q0 -6 3 -8.5" stroke="#182230" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          {/* Mini flag */}
          <line x1="11" y1="-12" x2="11" y2="-28" stroke="#ffffff" strokeWidth="1.6" />
          <path d="M11 -28 L20 -24 L11 -20 Z" fill="#ffb84d" />
        </motion.g>
      </svg>

      {/* Foreground Copy + Scene Switcher */}
      <div className="relative z-10 px-6 py-6 sm:px-8 sm:py-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4 min-h-[168px]">
        <div className="max-w-lg">
          <p
            className="text-xs font-medium tracking-wide uppercase mb-1.5"
            style={{ color: isNight ? 'rgba(244,201,107,0.92)' : 'rgba(29,78,118,0.86)' }}
          >
            Word of the year · {word || 'Bloom'}
          </p>
          <h1
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-tight"
            style={{ color: isNight ? '#ffffff' : '#1b2a38' }}
          >
            Welcome back, {displayName || 'friend'}
          </h1>
          <p
            className="text-sm mt-1.5 leading-relaxed"
            style={{ color: isNight ? 'rgba(232,238,252,0.86)' : 'rgba(38,56,74,0.82)' }}
          >
            {subtitle || `${Math.round(clamped * 100)}% up today’s summit trail — keep moving gently.`}
          </p>
        </div>

        {onSceneChange && (
          <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-end">
            {SCENE_OPTIONS.map((opt) => {
              const active = opt.id === scene;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSceneChange(opt.id)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-all"
                  style={{
                    background: active
                      ? isNight
                        ? 'rgba(244,201,107,0.92)'
                        : '#1d6fa3'
                      : isNight
                        ? 'rgba(255,255,255,0.12)'
                        : 'rgba(255,255,255,0.68)',
                    color: active ? (isNight ? '#161b2e' : '#ffffff') : isNight ? '#edf2ff' : '#243a4d',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
