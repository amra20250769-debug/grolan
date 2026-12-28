export type TimePhaseId = 'dawn' | 'morning' | 'noon' | 'afternoon' | 'sunset' | 'night';

export interface TimePhaseMeta {
  id: TimePhaseId;
  label: string;
  badgeColor: string;
  badgeText: string;
  note: string;
}

export function resolveTimePhase6(hour: number): TimePhaseMeta {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5 && h < 8) {
    return { id: 'dawn', label: 'Dawn', badgeColor: '#ffedd5', badgeText: '#c2410c', note: 'Soft pink horizon' };
  }
  if (h >= 8 && h < 11.5) {
    return { id: 'morning', label: 'Morning', badgeColor: '#fef9c3', badgeText: '#a16207', note: 'Bright & crisp' };
  }
  if (h >= 11.5 && h < 14.5) {
    return { id: 'noon', label: 'Noon', badgeColor: '#e0f2fe', badgeText: '#0369a1', note: 'Peak daylight' };
  }
  if (h >= 14.5 && h < 17.5) {
    return { id: 'afternoon', label: 'Afternoon', badgeColor: '#fde68a', badgeText: '#92400e', note: 'Warm golden breeze' };
  }
  if (h >= 17.5 && h < 20.5) {
    return { id: 'sunset', label: 'Sunset', badgeColor: '#fce7f3', badgeText: '#be185d', note: 'Amber & rose dusk' };
  }
  return { id: 'night', label: 'Night', badgeColor: '#e0e7ff', badgeText: '#3730a3', note: 'Calm starry sky' };
}

export function SkyPhaseOrb({
  hour,
  size = 220,
  className = '',
}: {
  hour: number;
  size?: number;
  className?: string;
}) {
  const phase = resolveTimePhase6(hour);

  const grad =
    phase.id === 'dawn'
      ? ['#ffd6a5', '#ff99ac', '#c8b6ff']
      : phase.id === 'morning'
        ? ['#fff8a6', '#ffe04d', '#f5b027']
        : phase.id === 'noon'
          ? ['#ffffff', '#fff07c', '#7dd3fc']
          : phase.id === 'afternoon'
            ? ['#ffef99', '#ffc857', '#f7934c']
            : phase.id === 'sunset'
              ? ['#ffd166', '#ef476f', '#7209b7']
              : ['#dbeafe', '#818cf8', '#312e81'];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 220 220"
      className={`select-none ${className}`}
      aria-label={`${phase.label} sky illustration`}
    >
      <defs>
        <radialGradient id={`sky-orb-${phase.id}`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor={grad[0]} />
          <stop offset="56%" stopColor={grad[1]} />
          <stop offset="100%" stopColor={grad[2]} />
        </radialGradient>
        <filter id="sky-orb-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="8" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Outer atmospheric glow */}
      <circle cx="110" cy="110" r="88" fill={grad[1]} opacity="0.2" filter="url(#sky-orb-soft)" />

      {/* Main orb */}
      <circle cx="110" cy="110" r="76" fill={`url(#sky-orb-${phase.id})`} />
      {/* Glossy top-left sheen */}
      <ellipse cx="86" cy="78" rx="34" ry="18" fill="#ffffff" opacity="0.3" transform="rotate(-24 86 78)" />

      {/* Phase-specific illustrated details */}
      {phase.id === 'dawn' && (
        <g>
          {/* Misty horizon cloud & waking eyes */}
          <path d="M 52 132 Q 70 116 94 128 Q 112 114 134 126 Q 154 118 168 134 Q 146 154 110 156 Q 72 156 52 132 Z" fill="#fff5f5" opacity="0.82" />
          <path d="M 86 102 Q 93 96 100 102" stroke="#6b21a8" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M 120 102 Q 127 96 134 102" stroke="#6b21a8" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M 102 115 Q 110 121 118 115" stroke="#9d174d" strokeWidth="2.8" fill="none" strokeLinecap="round" />
        </g>
      )}

      {phase.id === 'morning' && (
        <g>
          {/* Cheerful morning sun face + tiny rays */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1={110 + Math.cos((deg * Math.PI) / 180) * 84}
              y1={110 + Math.sin((deg * Math.PI) / 180) * 84}
              x2={110 + Math.cos((deg * Math.PI) / 180) * 95}
              y2={110 + Math.sin((deg * Math.PI) / 180) * 95}
              stroke="#facc15"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          ))}
          <circle cx="92" cy="104" r="5" fill="#78350f" />
          <circle cx="128" cy="104" r="5" fill="#78350f" />
          <circle cx="90" cy="102" r="1.8" fill="#ffffff" />
          <circle cx="126" cy="102" r="1.8" fill="#ffffff" />
          <ellipse cx="78" cy="116" rx="7" ry="4" fill="#fb7185" opacity="0.55" />
          <ellipse cx="142" cy="116" rx="7" ry="4" fill="#fb7185" opacity="0.55" />
          <path d="M 98 122 Q 110 133 122 122" stroke="#78350f" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </g>
      )}

      {phase.id === 'noon' && (
        <g>
          {/* Radiant noon sunburst with crisp floating cloud */}
          <circle cx="92" cy="100" r="4.8" fill="#1e293b" />
          <circle cx="128" cy="100" r="4.8" fill="#1e293b" />
          <rect x="82" y="92" width="21" height="15" rx="7" fill="rgba(15,23,42,0.78)" />
          <rect x="117" y="92" width="21" height="15" rx="7" fill="rgba(15,23,42,0.78)" />
          <line x1="103" y1="99" x2="117" y2="99" stroke="#0f172a" strokeWidth="3" />
          <path d="M 98 120 Q 110 130 122 120" stroke="#7c2d12" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <ellipse cx="148" cy="138" rx="22" ry="11" fill="#ffffff" opacity="0.88" />
          <ellipse cx="134" cy="138" rx="14" ry="9" fill="#ffffff" opacity="0.88" />
        </g>
      )}

      {phase.id === 'afternoon' && (
        <g>
          {/* Warm breezing clouds & relaxed happy smile */}
          <ellipse cx="70" cy="136" rx="20" ry="9.5" fill="#fff7ed" opacity="0.72" />
          <circle cx="92" cy="102" r="4.6" fill="#7c2d12" />
          <circle cx="128" cy="102" r="4.6" fill="#7c2d12" />
          <ellipse cx="78" cy="113" rx="6.5" ry="3.8" fill="#f97316" opacity="0.45" />
          <ellipse cx="142" cy="113" rx="6.5" ry="3.8" fill="#f97316" opacity="0.45" />
          <path d="M 99 119 Q 110 127 121 119" stroke="#7c2d12" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        </g>
      )}

      {phase.id === 'sunset' && (
        <g>
          {/* Melting dusk horizon waves + cozy flying birds */}
          <path d="M 52 130 Q 110 116 168 130 L 160 156 Q 110 182 60 156 Z" fill="#4c1d95" opacity="0.4" />
          <path d="M 78 96 Q 82 91 86 96 Q 90 91 94 96" stroke="#fff1f2" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M 126 88 Q 130 83 134 88 Q 138 83 142 88" stroke="#fff1f2" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M 96 112 Q 110 121 124 112" stroke="#ffffff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.9" />
        </g>
      )}

      {phase.id === 'night' && (
        <g>
          {/* Crescent moon glow, twinkling stars & snoozing eyes */}
          <circle cx="80" cy="76" r="2.6" fill="#fef08a" />
          <circle cx="144" cy="84" r="3" fill="#fef08a" />
          <circle cx="152" cy="122" r="2" fill="#e0e7ff" />
          <circle cx="72" cy="128" r="2.2" fill="#e0e7ff" />
          <path d="M 88 106 Q 96 114 104 106" stroke="#f8fafc" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <path d="M 118 106 Q 126 114 134 106" stroke="#f8fafc" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <path d="M 103 122 Q 110 127 117 122" stroke="#e0e7ff" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <text x="148" y="68" fontSize="16" fontWeight="700" fill="#fef08a" opacity="0.9">z</text>
          <text x="160" y="54" fontSize="20" fontWeight="700" fill="#fef08a" opacity="0.7">Z</text>
        </g>
      )}
    </svg>
  );
}
