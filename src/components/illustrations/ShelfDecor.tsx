export function FlickeringCandle({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 92" className={`select-none shrink-0 overflow-visible ${className}`} aria-hidden="true">
      <defs>
        <radialGradient id="candle-halo" cx="50%" cy="32%" r="50%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="candle-wax" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="55%" stopColor="#fffbeb" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
      </defs>
      {/* Warm flickering glow halo */}
      <circle cx="24" cy="24" r="24" fill="url(#candle-halo)" className="animate-candle-flicker" />
      {/* Animated Flame */}
      <g className="animate-candle-flicker">
        <path d="M 24 8 C 31 19, 31 28, 24 31 C 17 28, 17 19, 24 8 Z" fill="#f97316" />
        <path d="M 24 14 C 28 21, 28 27, 24 29 C 20 27, 20 21, 24 14 Z" fill="#fde047" />
        <ellipse cx="24" cy="26" rx="2.4" ry="3.2" fill="#ffffff" opacity="0.9" />
      </g>
      {/* Wick */}
      <line x1="24" y1="30" x2="24" y2="36" stroke="#292524" strokeWidth="1.6" strokeLinecap="round" />
      {/* Melted wax drips */}
      <rect x="14" y="36" width="20" height="46" rx="4" fill="url(#candle-wax)" />
      <path d="M 14 40 Q 17 52 19 42 Q 22 49 24 41 Q 27 55 30 42 Q 32 48 34 40 Z" fill="#ffffff" opacity="0.85" />
      {/* Brass holder saucer */}
      <ellipse cx="24" cy="84" rx="18" ry="4.5" fill="#b45309" />
      <rect x="10" y="79" width="28" height="5" rx="2.5" fill="#d97706" />
      <rect x="12" y="79.5" width="24" height="1.5" rx="0.7" fill="#fef08a" opacity="0.55" />
    </svg>
  );
}

export function CozyShelfCat({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 68" className={`select-none shrink-0 overflow-visible ${className}`} aria-label="Cozy curled shelf cat">
      {/* Soft shelf shadow */}
      <ellipse cx="48" cy="63" rx="36" ry="4.5" fill="rgba(0,0,0,0.22)" />
      {/* Curled tail sweeping around front */}
      <path d="M 74 52 C 92 48, 92 28, 76 34" fill="none" stroke="#ea580c" strokeWidth="8" strokeLinecap="round" />
      <path d="M 74 52 C 92 48, 92 28, 76 34" fill="none" stroke="#fb923c" strokeWidth="4" strokeLinecap="round" />
      {/* Sleeping body */}
      <ellipse cx="52" cy="48" rx="26" ry="15" fill="#f97316" />
      <path d="M 42 35 Q 46 44 42 52" stroke="#c2410c" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.55" />
      <path d="M 52 33 Q 56 42 52 50" stroke="#c2410c" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.55" />
      <path d="M 62 35 Q 65 44 61 52" stroke="#c2410c" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.55" />
      {/* Head nestled on paws */}
      <g transform="translate(29, 44)">
        {/* Ears */}
        <path d="M -11 -6 L -12 -19 L -2 -11 Z" fill="#f97316" />
        <path d="M -9 -8 L -10 -15 L -4 -10 Z" fill="#fda4af" />
        <path d="M 3 -11 L 12 -19 L 11 -6 Z" fill="#f97316" />
        <path d="M 4 -10 L 10 -15 L 9 -8 Z" fill="#fda4af" />
        {/* Face */}
        <ellipse cx="0" cy="0" rx="14" ry="11.5" fill="#fb923c" />
        {/* Closed peaceful eyes */}
        <path d="M -7 1 Q -4.5 4 -2 1" stroke="#431407" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M 2 1 Q 4.5 4 7 1" stroke="#431407" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        {/* Pink nose */}
        <path d="M -1.5 4.2 L 1.5 4.2 L 0 6 Z" fill="#fb7185" />
        {/* Tiny blush */}
        <ellipse cx="-8.5" cy="4.5" rx="2.5" ry="1.3" fill="#fda4af" opacity="0.65" />
        <ellipse cx="8.5" cy="4.5" rx="2.5" ry="1.3" fill="#fda4af" opacity="0.65" />
      </g>
      {/* Cute resting paws */}
      <ellipse cx="28" cy="59" rx="6.5" ry="3.6" fill="#ffedd5" />
      <ellipse cx="42" cy="60" rx="6" ry="3.4" fill="#ffedd5" />
      {/* Floating sleepy Zs */}
      <text x="14" y="20" fontSize="10" fontWeight="700" fill="#fbbf24" className="animate-snooze">z</text>
      <text x="23" y="12" fontSize="12" fontWeight="700" fill="#fde047" className="animate-snooze" style={{ animationDelay: '0.8s' }}>Z</text>
    </svg>
  );
}
