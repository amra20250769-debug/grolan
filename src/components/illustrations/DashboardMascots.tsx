import { useId } from 'react';
import { useMouseEyeOffset } from '../../hooks/useMouseEyes';

/** Rounded-square warm sunrise avatar shown at the top of the left sidebar rail */
export function GrolanCornerAvatar({ className = 'w-11 h-11' }: { className?: string }) {
  const id = useId();
  const eye = useMouseEyeOffset(2.1);
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`av-bg-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffec63" />
          <stop offset="52%" stopColor="#ffb648" />
          <stop offset="100%" stopColor="#f26b9a" />
        </linearGradient>
        <radialGradient id={`av-glow-${id}`} cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#fff7a8" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#fff7a8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#av-bg-${id})`} />
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#av-glow-${id})`} />
      <g className="animate-blink" style={{ transformOrigin: '32px 30px' }}>
        <g transform={`translate(${eye.x}, ${eye.y})`}>
          <ellipse cx="22" cy="29" rx="3.2" ry="4" fill="#3a211c" />
          <ellipse cx="42" cy="29" rx="3.2" ry="4" fill="#3a211c" />
          <circle cx="23" cy="27.5" r="1.2" fill="#fff" />
          <circle cx="43" cy="27.5" r="1.2" fill="#fff" />
        </g>
      </g>
      <ellipse cx="14" cy="36" rx="5.5" ry="3.2" fill="#f05f8c" opacity="0.55" />
      <ellipse cx="50" cy="36" rx="5.5" ry="3.2" fill="#f05f8c" opacity="0.55" />
      <path d="M 24 37 Q 32 45 40 37" fill="none" stroke="#3a211c" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

/** Curled sleeping orange tabby cat perched above the Sun Dial card */
export function SleepingCatPerch({ className = 'w-20 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 110 72" className={`${className} overflow-visible select-none`} aria-hidden="true">
      {/* Floating snooze z's */}
      <text x="68" y="20" className="text-[11px] font-medium animate-snooze" fill="#5e6577">z</text>
      <text x="78" y="9" className="text-[10px] font-medium animate-snooze" style={{ animationDelay: '0.8s' }} fill="#7e8596">z</text>
      {/* Tail curled on left */}
      <path
        d="M 24 54 C 12 46 12 24 22 20 C 28 18 30 24 24 30"
        fill="none"
        stroke="#ec8a3f"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path d="M 16 40 C 18 39 20 39 22 40" fill="none" stroke="#c86522" strokeWidth="2.5" strokeLinecap="round" />
      {/* Curled body */}
      <ellipse cx="47" cy="51" rx="26" ry="15" fill="#f2994a" />
      {/* Stripes */}
      <path d="M 35 38 Q 37 46 34 52" fill="none" stroke="#d46b28" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M 45 36 Q 47 45 44 52" fill="none" stroke="#d46b28" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M 55 37 Q 56 44 53 50" fill="none" stroke="#d46b28" strokeWidth="3" strokeLinecap="round" />
      {/* Ears */}
      <path d="M 54 38 L 57 25 L 67 34 Z" fill="#f2994a" />
      <path d="M 70 36 L 78 24 L 82 40 Z" fill="#f2994a" />
      <path d="M 57 35 L 59 29 L 64 34 Z" fill="#f8b4a0" />
      <path d="M 72 35 L 77 29 L 79 37 Z" fill="#f8b4a0" />
      {/* Head */}
      <ellipse cx="68" cy="49" rx="16" ry="13.5" fill="#f6a85c" />
      {/* Closed sleeping eyes */}
      <path d="M 58 49 Q 62 53 66 49" fill="none" stroke="#472a1d" strokeWidth="2" strokeLinecap="round" />
      <path d="M 71 49 Q 75 53 79 49" fill="none" stroke="#472a1d" strokeWidth="2" strokeLinecap="round" />
      {/* Tiny nose & paws */}
      <circle cx="68.5" cy="54" r="1.8" fill="#d96a6c" />
      <ellipse cx="44" cy="63" rx="7" ry="4" fill="#fbe2c8" />
      <ellipse cx="60" cy="63" rx="6.5" ry="4" fill="#fbe2c8" />
      <ellipse cx="75" cy="62" rx="6.5" ry="4" fill="#fbe2c8" />
    </svg>
  );
}

/** Plush textured sunny yellow smiling sun orb (or sleepy moon orb at night) */
export function PlushSunOrb({
  sleeping = false,
  size = 190,
  className = '',
}: {
  sleeping?: boolean;
  size?: number;
  className?: string;
}) {
  const id = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 220 220"
      className={`${className} overflow-visible select-none`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`halo-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={sleeping ? '#9bb8f2' : '#ffe366'} stopOpacity={sleeping ? '0.45' : '0.48'} />
          <stop offset="65%" stopColor={sleeping ? '#a6bff2' : '#ffe880'} stopOpacity="0.18" />
          <stop offset="100%" stopColor={sleeping ? '#a6bff2' : '#ffe880'} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`plush-sun-${id}`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#fff8d6" />
          <stop offset="38%" stopColor="#ffe770" />
          <stop offset="76%" stopColor="#f8cc58" />
          <stop offset="100%" stopColor="#e8b058" />
        </radialGradient>
        <radialGradient id={`plush-moon-${id}`} cx="36%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#fffdf2" />
          <stop offset="55%" stopColor="#dfe7fa" />
          <stop offset="100%" stopColor="#a7b9e6" />
        </radialGradient>
        {/* Subtle chalky matte grain matching the illustrated sun */}
        <filter id={`grain-${id}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" result="noise" />
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.08 0" in="noise" result="softNoise" />
          <feComposite in="softNoise" in2="SourceGraphic" operator="atop" result="textured" />
          <feBlend in="SourceGraphic" in2="textured" mode="multiply" />
        </filter>
      </defs>

      {/* Ambient warm outer glow */}
      <circle cx="110" cy="110" r="108" fill={`url(#halo-${id})`} />

      {/* Plush body */}
      <g className="animate-bob" style={{ animationDuration: sleeping ? '4s' : '3.2s' }}>
        <circle
          cx="110"
          cy="110"
          r="76"
          fill={sleeping ? `url(#plush-moon-${id})` : `url(#plush-sun-${id})`}
          filter={`url(#grain-${id})`}
        />
        {/* Soft highlight crescent */}
        <ellipse
          cx="84"
          cy="72"
          rx="30"
          ry="16"
          fill="#ffffff"
          opacity={sleeping ? '0.45' : '0.42'}
          transform="rotate(-24 84 72)"
        />
        {/* Soft lower peach shade */}
        {!sleeping && (
          <path
            d="M 42 135 A 76 76 0 0 0 178 135 A 95 55 0 0 1 42 135 Z"
            fill="#e4a95a"
            opacity="0.2"
          />
        )}

        {!sleeping ? (
          <g transform="translate(110, 112)">
            {/* Rosy plush cheeks */}
            <ellipse cx="-30" cy="12" rx="11" ry="6.5" fill="#f39c9a" opacity="0.65" />
            <ellipse cx="30" cy="12" rx="11" ry="6.5" fill="#f39c9a" opacity="0.65" />
            {/* Blinking oval eyes with playful slight tilt */}
            <g className="animate-blink" style={{ transformOrigin: '0px -4px' }}>
              <ellipse cx="-20" cy="-4" rx="7" ry="8.5" transform="rotate(-8 -20 -4)" fill="#3b2626" />
              <ellipse cx="20" cy="-4" rx="7" ry="8.5" transform="rotate(8 20 -4)" fill="#3b2626" />
              <circle cx="-17.5" cy="-7" r="2.6" fill="#ffffff" />
              <circle cx="22.5" cy="-7" r="2.6" fill="#ffffff" />
            </g>
            {/* Happy open smiling mouth */}
            <path
              d="M -17 6 Q 0 11 17 6 Q 14 27 0 27 Q -14 27 -17 6 Z"
              fill="#422929"
            />
          </g>
        ) : (
          <g transform="translate(110, 112)">
            <circle cx="-24" cy="24" r="9" fill="#b4c4ec" opacity="0.45" />
            <circle cx="30" cy="18" r="7" fill="#b4c4ec" opacity="0.4" />
            {/* Closed curved sleeping eyes */}
            <path d="M -28 -4 Q -20 6 -12 -4" fill="none" stroke="#3c4666" strokeWidth="4" strokeLinecap="round" />
            <path d="M 12 -4 Q 20 6 28 -4" fill="none" stroke="#3c4666" strokeWidth="4" strokeLinecap="round" />
            {/* Rosy blush */}
            <ellipse cx="-30" cy="10" rx="9" ry="5" fill="#e59bb0" opacity="0.45" />
            <ellipse cx="30" cy="10" rx="9" ry="5" fill="#e59bb0" opacity="0.45" />
            {/* Gentle snooze smile */}
            <path d="M -8 14 Q 0 20 8 14" fill="none" stroke="#3c4666" strokeWidth="3.2" strokeLinecap="round" />
            <text x="42" y="-34" className="text-[20px] font-medium animate-snooze" fill="#dde6fb">z</text>
            <text x="58" y="-54" className="text-[16px] font-medium animate-snooze" style={{ animationDelay: '0.8s' }} fill="#eef2ff">z</text>
          </g>
        )}
      </g>
    </svg>
  );
}

/** Cute yellow sleeping orb on the Sleep card */
export function SleepOrbBadge({ className = 'w-16 h-16' }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 90 90" className={`${className} overflow-visible`} aria-hidden="true">
      <defs>
        <radialGradient id={`slp-${id}`} cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#fff9d6" />
          <stop offset="65%" stopColor="#fde377" />
          <stop offset="100%" stopColor="#f0ca5d" />
        </radialGradient>
      </defs>
      <circle cx="45" cy="48" r="38" fill="#ffe98a" opacity="0.32" />
      <g className="animate-bob" style={{ animationDuration: '3.8s' }}>
        <circle cx="45" cy="48" r="30" fill={`url(#slp-${id})`} />
        <ellipse cx="32" cy="54" rx="5" ry="3" fill="#f3a69c" opacity="0.55" />
        <ellipse cx="58" cy="54" rx="5" ry="3" fill="#f3a69c" opacity="0.55" />
        <path d="M 33 48 Q 37 53 41 48" fill="none" stroke="#4f3728" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M 49 48 Q 53 53 57 48" fill="none" stroke="#4f3728" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M 42 56 Q 45 59 48 56" fill="none" stroke="#4f3728" strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <text x="58" y="24" className="text-[11px] font-medium animate-snooze" fill="#6b7280">z</text>
      <text x="66" y="13" className="text-[9px] font-medium animate-snooze" style={{ animationDelay: '0.8s' }} fill="#8a92a4">z</text>
    </svg>
  );
}

/** Tiny green sprout peeking over the book cover on the Reading card */
export function ReadingSproutPeek({ className = 'w-10 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 28" className={className} aria-hidden="true">
      <line x1="15" y1="12" x2="10" y2="5" stroke="#22c55e" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="29" y1="12" x2="34" y2="5" stroke="#22c55e" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="9.5" cy="4.5" r="2.2" fill="#4ade80" />
      <circle cx="34.5" cy="4.5" r="2.2" fill="#4ade80" />
      <path d="M 8 28 C 8 12 36 12 36 28 Z" fill="#4ade80" />
      <circle cx="17" cy="21" r="1.8" fill="#14532d" />
      <circle cx="27" cy="21" r="1.8" fill="#14532d" />
    </svg>
  );
}

/** Vibrant duck bobbing cleanly inside blue water waves with zero edge clipping */
export function CardDuckGraphic({ waterPct }: { waterPct: number }) {
  const pct = Math.max(12, Math.min(92, waterPct));
  const surfaceY = 122 - (pct / 100) * 52;
  const eye = useMouseEyeOffset(1.4);
  return (
    <svg
      viewBox="0 0 220 150"
      preserveAspectRatio="xMidYMax slice"
      className="w-full h-full block"
      aria-hidden="true"
    >
      {/* Full-width matte water waves stretching safely past card edges */}
      <path
        d={`M -24 ${surfaceY} Q 35 ${surfaceY - 8} 96 ${surfaceY} T 244 ${surfaceY} V 180 H -24 Z`}
        fill="#1e6ee0"
        opacity="0.48"
      />
      <path
        d={`M -24 ${surfaceY + 12} Q 52 ${surfaceY + 4} 120 ${surfaceY + 12} T 244 ${surfaceY + 12} V 180 H -24 Z`}
        fill="#1658be"
        opacity="0.42"
      />

      {/* Cute floating duck positioned safely away from card edges */}
      <g transform={`translate(148, ${Math.max(46, Math.min(90, surfaceY - 22))})`} className="animate-bob" style={{ animationDuration: '2.8s' }}>
        <ellipse cx="0" cy="18" rx="18" ry="11.5" fill="#ffe135" />
        <path d="M -11 16 Q -1 10 8 17 Q -1 24 -11 16" fill="#f2c41d" />
        <path d="M -17 15 Q -23 9 -14 10 Z" fill="#ffe135" />
        <circle cx="11" cy="3" r="10.5" fill="#ffe135" />
        <ellipse cx="21" cy="4.5" rx="6.2" ry="3.2" fill="#ff7b24" />
        <g className="animate-blink" style={{ transformOrigin: '14px 1.5px' }}>
          <g transform={`translate(${eye.x * 0.65}, ${eye.y * 0.65})`}>
            <circle cx="14.5" cy="1.5" r="2" fill="#2c2017" />
            <circle cx="15.2" cy="0.8" r="0.7" fill="#fff" />
          </g>
        </g>
        <circle cx="7.5" cy="6" r="2.6" fill="#ff9e85" opacity="0.55" />
      </g>
    </svg>
  );
}

/** Sun peeking up from bottom-right of the Trip countdown card */
export function TripPeekingSun() {
  const id = useId();
  return (
    <svg viewBox="0 0 130 130" className="w-full h-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id={`trip-sun-${id}`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fff7a3" />
          <stop offset="65%" stopColor="#ffc94a" />
          <stop offset="100%" stopColor="#f29238" />
        </radialGradient>
      </defs>
      <circle cx="80" cy="84" r="68" fill="#ffd966" opacity="0.28" />
      <g className="animate-bob" style={{ animationDuration: '3.6s' }}>
        <circle cx="80" cy="84" r="52" fill={`url(#trip-sun-${id})`} />
        <g className="animate-blink" style={{ transformOrigin: '76px 76px' }}>
          <ellipse cx="64" cy="76" rx="4.6" ry="5.6" fill="#3a231c" />
          <ellipse cx="89" cy="76" rx="4.6" ry="5.6" fill="#3a231c" />
          <circle cx="65.5" cy="74" r="1.5" fill="#fff" />
          <circle cx="90.5" cy="74" r="1.5" fill="#fff" />
        </g>
        <ellipse cx="56" cy="85" rx="6" ry="3.4" fill="#ef7e78" opacity="0.48" />
        <ellipse cx="97" cy="85" rx="6" ry="3.4" fill="#ef7e78" opacity="0.48" />
        <path d="M 67 86 Q 76.5 96 86 86 Z" fill="#3a231c" />
      </g>
    </svg>
  );
}

/** Playful smiling blue-periwinkle drop buddy with tiny party hat for Calendar header */
export function CalendarDropBuddy({ className = 'w-12 h-14' }: { className?: string }) {
  const id = useId();
  const eye = useMouseEyeOffset(2.1);
  return (
    <svg viewBox="0 0 68 80" className={`${className} overflow-visible select-none`} aria-hidden="true">
      <defs>
        <radialGradient id={`cal-drop-${id}`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#a5b8ff" />
          <stop offset="55%" stopColor="#6f89f7" />
          <stop offset="100%" stopColor="#5869d8" />
        </radialGradient>
      </defs>
      <g className="animate-bob" style={{ animationDuration: '2.9s' }}>
        {/* Tiny confetti party hat */}
        <path d="M 29 22 L 38 4 L 46 23 Z" fill="#ffe029" />
        <path d="M 32 16 L 42 15" stroke="#f05f9a" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="38" cy="4" r="3.2" fill="#f05f9a" />
        {/* Round drop body */}
        <path
          d="M 34 18 C 52 18 58 34 58 49 C 58 64 47 72 34 72 C 21 72 10 64 10 49 C 10 34 16 18 34 18 Z"
          fill={`url(#cal-drop-${id})`}
        />
        {/* Soft highlight */}
        <ellipse cx="24" cy="34" rx="7" ry="11" fill="#ffffff" opacity="0.28" transform="rotate(18 24 34)" />
        {/* Cute arms waving gently */}
        <path d="M 11 50 C 5 49 4 44 8 42" fill="none" stroke="#6f89f7" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M 57 50 C 63 49 64 44 60 42" fill="none" stroke="#6f89f7" strokeWidth="5.5" strokeLinecap="round" />
        {/* Little feet */}
        <ellipse cx="25" cy="73" rx="6" ry="3.2" fill="#4f5ec4" />
        <ellipse cx="43" cy="73" rx="6" ry="3.2" fill="#4f5ec4" />
        {/* Happy blinking eyes */}
        <g className="animate-blink" style={{ transformOrigin: '34px 44px' }}>
          <g transform={`translate(${eye.x}, ${eye.y})`}>
            <ellipse cx="25" cy="44" rx="3.4" ry="4.2" fill="#232245" />
            <ellipse cx="43" cy="44" rx="3.4" ry="4.2" fill="#232245" />
            <circle cx="26.2" cy="42.5" r="1.2" fill="#fff" />
            <circle cx="44.2" cy="42.5" r="1.2" fill="#fff" />
          </g>
        </g>
        {/* Rosy cheeks */}
        <ellipse cx="18" cy="51" rx="4.2" ry="2.5" fill="#f082b4" opacity="0.55" />
        <ellipse cx="50" cy="51" rx="4.2" ry="2.5" fill="#f082b4" opacity="0.55" />
        {/* Happy smile */}
        <path d="M 27 52 Q 34 60 41 52" fill="none" stroke="#232245" strokeWidth="2.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Cute smiling coral-pink buddy wearing a striped sweatband for the Health section */
export function HeadbandGymBuddy({
  className = 'w-12 h-12',
  lifting = false,
}: {
  className?: string;
  lifting?: boolean;
}) {
  const id = useId();
  const eye = useMouseEyeOffset(2);
  return (
    <svg viewBox="0 0 84 80" className={`${className} overflow-visible select-none`} aria-hidden="true">
      <defs>
        <radialGradient id={`gym-b-${id}`} cx="36%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#ffaa9e" />
          <stop offset="60%" stopColor="#f87171" />
          <stop offset="100%" stopColor="#e14d58" />
        </radialGradient>
      </defs>
      <g className="animate-bob" style={{ animationDuration: lifting ? '1.8s' : '2.8s' }}>
        {lifting && (
          <g className="animate-bob" style={{ animationDuration: '1.8s', transformOrigin: '42px 10px' }}>
            <rect x="10" y="10" width="64" height="5" rx="2.5" fill="#fde047" />
            <rect x="6" y="4" width="8" height="17" rx="3" fill="#eab308" />
            <rect x="70" y="4" width="8" height="17" rx="3" fill="#eab308" />
          </g>
        )}
        {/* Little arms */}
        <path
          d={lifting ? 'M 19 42 L 16 14' : 'M 18 46 Q 10 46 12 38'}
          fill="none"
          stroke="#f87171"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <path
          d={lifting ? 'M 65 42 L 68 14' : 'M 66 46 Q 74 46 72 38'}
          fill="none"
          stroke="#f87171"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        {/* Feet */}
        <ellipse cx="32" cy="70" rx="6" ry="3.5" fill="#c93b48" />
        <ellipse cx="52" cy="70" rx="6" ry="3.5" fill="#c93b48" />
        {/* Round body */}
        <circle cx="42" cy="46" r="24" fill={`url(#gym-b-${id})`} />
        {/* Striped sweatband */}
        <path d="M 19 37 Q 42 29 65 37 L 64 43 Q 42 35 20 43 Z" fill="#ffffff" />
        <path d="M 20 39 Q 42 32 64 39" fill="none" stroke="#3b6ff5" strokeWidth="2.8" />
        {/* Happy blinking eyes */}
        <g className="animate-blink" style={{ transformOrigin: '42px 49px' }}>
          <g transform={`translate(${eye.x}, ${eye.y})`}>
            <ellipse cx="34" cy="49" rx="2.8" ry="3.5" fill="#3a1c22" />
            <ellipse cx="50" cy="49" rx="2.8" ry="3.5" fill="#3a1c22" />
            <circle cx="35" cy="47.8" r="1" fill="#fff" />
            <circle cx="51" cy="47.8" r="1" fill="#fff" />
          </g>
        </g>
        <ellipse cx="27" cy="54" rx="4" ry="2.2" fill="#ffccd5" opacity="0.55" />
        <ellipse cx="57" cy="54" rx="4" ry="2.2" fill="#ffccd5" opacity="0.55" />
        <path d="M 35 55 Q 42 62 49 55" fill="none" stroke="#3a1c22" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Tiny happy beige walking face icon on the Steps card */
export function TinyStepsFace({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" className={`${className} overflow-visible`} aria-hidden="true">
      <g className="animate-bob" style={{ animationDuration: '2.4s' }}>
        <circle cx="22" cy="22" r="16" fill="#fef3c7" stroke="#f5d08a" strokeWidth="1.5" />
        <circle cx="16.5" cy="21" r="2" fill="#3b2618" />
        <circle cx="27.5" cy="21" r="2" fill="#3b2618" />
        <ellipse cx="13" cy="25" rx="2.8" ry="1.8" fill="#f8a5a5" opacity="0.65" />
        <ellipse cx="31" cy="25" rx="2.8" ry="1.8" fill="#f8a5a5" opacity="0.65" />
        <path d="M 18 26 Q 22 30 26 26" fill="none" stroke="#3b2618" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Cute smiling golden coin buddy with a tiny dark bowler hat for Money header */
export function CoinHatBuddy({ className = 'w-12 h-14' }: { className?: string }) {
  const id = useId();
  const eye = useMouseEyeOffset(2);
  return (
    <svg viewBox="0 0 72 82" className={`${className} overflow-visible select-none`} aria-hidden="true">
      <defs>
        <radialGradient id={`coin-h-${id}`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#fff7a8" />
          <stop offset="55%" stopColor="#ffd748" />
          <stop offset="100%" stopColor="#e8a422" />
        </radialGradient>
      </defs>
      <g className="animate-bob" style={{ animationDuration: '2.9s' }}>
        {/* Tiny bowler hat */}
        <ellipse cx="36" cy="21" rx="18" ry="4" fill="#23242b" />
        <path d="M 24 21 C 24 6 48 6 48 21 Z" fill="#2d2e38" />
        <rect x="24" y="16" width="24" height="3" fill="#f59e0b" />
        {/* Round golden body */}
        <ellipse cx="36" cy="48" rx="22" ry="25" fill={`url(#coin-h-${id})`} />
        <path d="M 15 49 Q 8 47 11 40" fill="none" stroke="#f5b82e" strokeWidth="5" strokeLinecap="round" />
        <path d="M 57 49 Q 64 47 61 40" fill="none" stroke="#f5b82e" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="28" cy="73" rx="5.5" ry="3" fill="#c98512" />
        <ellipse cx="44" cy="73" rx="5.5" ry="3" fill="#c98512" />
        <g className="animate-blink" style={{ transformOrigin: '36px 46px' }}>
          <g transform={`translate(${eye.x}, ${eye.y})`}>
            <ellipse cx="28" cy="46" rx="2.9" ry="3.8" fill="#3a2612" />
            <ellipse cx="44" cy="46" rx="2.9" ry="3.8" fill="#3a2612" />
            <circle cx="29" cy="44.8" r="1.1" fill="#fff" />
            <circle cx="45" cy="44.8" r="1.1" fill="#fff" />
          </g>
        </g>
        <ellipse cx="21" cy="52" rx="4" ry="2.2" fill="#f5907c" opacity="0.55" />
        <ellipse cx="51" cy="52" rx="4" ry="2.2" fill="#f5907c" opacity="0.55" />
        <path d="M 29 53 Q 36 61 43 53" fill="none" stroke="#3a2612" strokeWidth="2.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Cute plush smiling coin orb for Left this month card */
export function CoinFaceBadge({ className = 'w-12 h-12' }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 60 60" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`cf-${id}`} cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#fff8cc" />
          <stop offset="65%" stopColor="#fde073" />
          <stop offset="100%" stopColor="#f0bc42" />
        </radialGradient>
      </defs>
      <circle cx="30" cy="30" r="26" fill={`url(#cf-${id})`} stroke="#e2ad38" strokeWidth="1.5" />
      <circle cx="22" cy="28" r="2.6" fill="#3b2618" />
      <circle cx="38" cy="28" r="2.6" fill="#3b2618" />
      <ellipse cx="17" cy="34" rx="4" ry="2.2" fill="#f39c9a" opacity="0.5" />
      <ellipse cx="43" cy="34" rx="4" ry="2.2" fill="#f39c9a" opacity="0.5" />
      <path d="M 24 35 Q 30 43 36 35 Z" fill="#3b2618" />
    </svg>
  );
}

/** Cute smiling warm flame buddy for Next bill card */
export function FlameBillBuddy({ className = 'w-12 h-14' }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 60 72" className={`${className} overflow-visible`} aria-hidden="true">
      <defs>
        <linearGradient id={`fl-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff59d" />
          <stop offset="60%" stopColor="#ffe066" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <g className="animate-bob" style={{ animationDuration: '2.4s' }}>
        <path
          d="M 30 6 C 39 22 50 31 50 46 C 50 58 41 66 30 66 C 19 66 10 58 10 46 C 10 34 19 25 24 18 C 25 22 27 24 27 24 C 28 16 30 6 30 6 Z"
          fill={`url(#fl-${id})`}
        />
        <circle cx="23" cy="45" r="2.5" fill="#452718" />
        <circle cx="37" cy="45" r="2.5" fill="#452718" />
        <ellipse cx="18" cy="50" rx="3.4" ry="2" fill="#f4726c" opacity="0.5" />
        <ellipse cx="42" cy="50" rx="3.4" ry="2" fill="#f4726c" opacity="0.5" />
        <path d="M 24 51 Q 30 57 36 51" fill="none" stroke="#452718" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Cute smiling sky-blue round buddy wearing round reading glasses for Library header */
export function GlassesBookBuddy({ className = 'w-12 h-12' }: { className?: string }) {
  const id = useId();
  const eye = useMouseEyeOffset(2.1);
  return (
    <svg viewBox="0 0 72 72" className={`${className} overflow-visible select-none`} aria-hidden="true">
      <defs>
        <radialGradient id={`lib-b-${id}`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#99e2ff" />
          <stop offset="60%" stopColor="#4db8ff" />
          <stop offset="100%" stopColor="#2687e8" />
        </radialGradient>
      </defs>
      <g className="animate-bob" style={{ animationDuration: '3s' }}>
        <circle cx="36" cy="36" r="24" fill={`url(#lib-b-${id})`} />
        {/* Little feet */}
        <ellipse cx="26" cy="61" rx="5.5" ry="3" fill="#1e6fc4" />
        <ellipse cx="46" cy="61" rx="5.5" ry="3" fill="#1e6fc4" />
        {/* Reading glasses */}
        <g fill="rgba(255,255,255,0.28)" stroke="#1e293b" strokeWidth="2.8">
          <circle cx="26" cy="34" r="9.5" />
          <circle cx="46" cy="34" r="9.5" />
        </g>
        <line x1="35.5" y1="34" x2="36.5" y2="34" stroke="#1e293b" strokeWidth="2.8" />
        {/* Blinking eyes behind glasses */}
        <g className="animate-blink" style={{ transformOrigin: '36px 34px' }}>
          <g transform={`translate(${eye.x}, ${eye.y})`}>
            <circle cx="26" cy="34" r="3" fill="#1e293b" />
            <circle cx="46" cy="34" r="3" fill="#1e293b" />
            <circle cx="27" cy="32.8" r="1" fill="#ffffff" />
            <circle cx="47" cy="32.8" r="1" fill="#ffffff" />
          </g>
        </g>
        <path d="M 31 46 Q 36 51 41 46" fill="none" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Tiny green bookworm peeking from the last book slot */
export function TinyBookworm({ className = 'w-7 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 34 48" className={className} aria-hidden="true">
      <line x1="12" y1="12" x2="8" y2="4" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" />
      <line x1="22" y1="12" x2="26" y2="4" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" />
      <circle cx="7.5" cy="3.5" r="2" fill="#86efac" />
      <circle cx="26.5" cy="3.5" r="2" fill="#86efac" />
      <rect x="6" y="12" width="22" height="36" rx="11" fill="#4ade80" stroke="#16a34a" strokeWidth="1.2" />
      <circle cx="13" cy="22" r="2" fill="#14532d" />
      <circle cx="21" cy="22" r="2" fill="#14532d" />
      <path d="M 13 28 Q 17 31 21 28" fill="none" stroke="#14532d" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}/** Cute smiling purple round buddy holding a yellow pencil for Journal header */
export function JournalPencilBuddy({ className = 'w-12 h-12' }: { className?: string }) {
  const id = useId();
  const eye = useMouseEyeOffset(2);
  return (
    <svg viewBox="0 0 80 80" className={`${className} overflow-visible select-none`} aria-hidden="true">
      <defs>
        <radialGradient id={`jrnl-b-${id}`} cx="36%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#d4b5ff" />
          <stop offset="56%" stopColor="#9c72f5" />
          <stop offset="100%" stopColor="#774ee0" />
        </radialGradient>
      </defs>
      <g className="animate-bob" style={{ animationDuration: '3.1s' }}>
        {/* Little feet */}
        <ellipse cx="29" cy="67" rx="6" ry="3.4" fill="#633bc4" />
        <ellipse cx="47" cy="67" rx="6" ry="3.4" fill="#633bc4" />
        {/* Round plush body */}
        <circle cx="38" cy="42" r="24" fill={`url(#jrnl-b-${id})`} />
        <ellipse cx="28" cy="27" rx="9" ry="5" fill="#ffffff" opacity="0.28" transform="rotate(-24 28 27)" />
        {/* Tiny waving left arm */}
        <path d="M 15 44 Q 9 43 11 36" fill="none" stroke="#9c72f5" strokeWidth="6" strokeLinecap="round" />
        {/* Happy blinking eyes */}
        <g className="animate-blink" style={{ transformOrigin: '38px 40px' }}>
          <g transform={`translate(${eye.x}, ${eye.y})`}>
            <ellipse cx="30" cy="40" rx="2.9" ry="3.6" fill="#2d1e4f" />
            <ellipse cx="46" cy="40" rx="2.9" ry="3.6" fill="#2d1e4f" />
            <circle cx="31" cy="38.8" r="1.1" fill="#ffffff" />
            <circle cx="47" cy="38.8" r="1.1" fill="#ffffff" />
          </g>
        </g>
        {/* Rosy cheeks */}
        <ellipse cx="23" cy="45" rx="4" ry="2.2" fill="#f9a8d4" opacity="0.6" />
        <ellipse cx="53" cy="45" rx="4" ry="2.2" fill="#f9a8d4" opacity="0.6" />
        {/* Cute smile */}
        <path d="M 32 47 Q 38 53 44 47" fill="none" stroke="#2d1e4f" strokeWidth="2.4" strokeLinecap="round" />
        {/* Right arm holding pencil */}
        <path d="M 59 44 Q 65 42 62 34" fill="none" stroke="#8a5ce8" strokeWidth="6" strokeLinecap="round" />
        {/* Yellow pencil tilted diagonally */}
        <g transform="translate(57, 29) rotate(36)">
          <rect x="-4" y="-20" width="8" height="22" rx="1.5" fill="#ffd43b" />
          <rect x="-4" y="-24" width="8" height="5" rx="1.5" fill="#f472b6" />
          <rect x="-4" y="-20" width="8" height="2.4" fill="#cbd5e1" />
          <path d="M -4 2 L 0 9 L 4 2 Z" fill="#fde68a" />
          <path d="M -1.5 6.4 L 0 9 L 1.5 6.4 Z" fill="#334155" />
        </g>
      </g>
    </svg>
  );
}

/** Cute paper sailboat bobbing on the blue Gratitude card */
export function PaperSailboat({ className = 'w-14 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 56" className={`${className} overflow-visible select-none`} aria-hidden="true">
      <g className="animate-bob" style={{ animationDuration: '3.4s' }}>
        {/* Main white sail */}
        <path d="M 32 6 L 52 34 L 32 34 Z" fill="#ffffff" />
        {/* Soft blue-tinted front sail */}
        <path d="M 29 12 L 15 34 L 29 34 Z" fill="#e0efff" />
        {/* Mast */}
        <line x1="30.5" y1="6" x2="30.5" y2="38" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
        {/* Warm coral-orange hull */}
        <path d="M 10 35 L 55 35 L 47 47 L 18 47 Z" fill="#f97352" />
        <path d="M 14 39 L 51 39" stroke="#ffbaa6" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        {/* Tiny water ripple underneath */}
        <path d="M 6 50 Q 20 47 32 50 T 58 50" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
      </g>
    </svg>
  );
}

/** Crisp circular white mood face icon matching the "How does today feel?" card */
export function MoodFaceIcon({
  mood,
  className = 'w-11 h-11',
}: {
  mood: 'low' | 'tired' | 'steady' | 'calm' | 'radiant';
  className?: string;
}) {
  return (
    <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
      <circle cx="28" cy="28" r="24" fill="#ffffff" />
      {/* Rosy cheeks on calmer/happier moods */}
      {(mood === 'steady' || mood === 'calm' || mood === 'radiant') && (
        <>
          <ellipse cx="16.5" cy="31.5" rx="4.2" ry="2.4" fill="#fca5a5" opacity={mood === 'radiant' ? 0.8 : 0.65} />
          <ellipse cx="39.5" cy="31.5" rx="4.2" ry="2.4" fill="#fca5a5" opacity={mood === 'radiant' ? 0.8 : 0.65} />
        </>
      )}
      {mood === 'low' && (
        <g>
          {/* Worried brows */}
          <path d="M 17 22 L 22 19.5" stroke="#2c2530" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M 39 22 L 34 19.5" stroke="#2c2530" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="20.5" cy="26" r="2.6" fill="#2c2530" />
          <circle cx="35.5" cy="26" r="2.6" fill="#2c2530" />
          <path d="M 21 37 Q 28 31 35 37" fill="none" stroke="#2c2530" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {mood === 'tired' && (
        <g>
          <path d="M 17.5 23 L 22 21" stroke="#2c2530" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M 38.5 23 L 34 21" stroke="#2c2530" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="20.5" cy="26.5" r="2.5" fill="#2c2530" />
          <circle cx="35.5" cy="26.5" r="2.5" fill="#2c2530" />
          <path d="M 22 36 Q 28 32 34 36" fill="none" stroke="#2c2530" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
      {mood === 'steady' && (
        <g>
          <path d="M 17.5 26 L 23 26" stroke="#2c2530" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 33 26 L 38.5 26" stroke="#2c2530" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 23.5 34.5 L 32.5 34.5" stroke="#2c2530" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {mood === 'calm' && (
        <g>
          <circle cx="20" cy="25" r="2.6" fill="#2c2530" />
          <circle cx="36" cy="25" r="2.6" fill="#2c2530" />
          <circle cx="20.9" cy="24" r="0.9" fill="#ffffff" />
          <circle cx="36.9" cy="24" r="0.9" fill="#ffffff" />
          <path d="M 20.5 32.5 Q 28 40 35.5 32.5" fill="none" stroke="#2c2530" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      )}
      {mood === 'radiant' && (
        <g>
          <circle cx="20" cy="24" r="3.1" fill="#2c2530" />
          <circle cx="36" cy="24" r="3.1" fill="#2c2530" />
          <circle cx="21" cy="22.8" r="1.1" fill="#ffffff" />
          <circle cx="37" cy="22.8" r="1.1" fill="#ffffff" />
          <path d="M 19 31 Q 28 33 37 31 Q 35 42 28 42 Q 21 42 19 31 Z" fill="#2c2530" />
          <path d="M 24 38.5 Q 28 41.5 32 38.5 Q 28 36.5 24 38.5 Z" fill="#f472b6" />
        </g>
      )}
    </svg>
  );
}

/** Playful peak/star mascot with mouse-tracking eyes for the Goals header */
export function GoalsPeakMascot({ className = 'w-12 h-12' }: { className?: string }) {
  const id = useId();
  const eye = useMouseEyeOffset(1.8);
  return (
    <svg viewBox="0 0 68 68" className={`${className} overflow-visible select-none`} aria-hidden="true">
      <defs>
        <linearGradient id={`peak-grad-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7cc0ff" />
          <stop offset="55%" stopColor="#657ef5" />
          <stop offset="100%" stopColor="#8c58d9" />
        </linearGradient>
      </defs>
      {/* Flag pole & golden pennant */}
      <line x1="34" y1="6" x2="34" y2="20" stroke="#3b2f5e" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M 34 6 L 50 11 L 34 16 Z" fill="#ffd84d" stroke="#d99a1e" strokeWidth="1" strokeLinejoin="round" />
      {/* Soft rounded mountain body */}
      <path
        d="M 8 56 Q 6 50 12 41 L 26 20 Q 34 11 42 20 L 56 41 Q 62 50 60 56 Q 58 61 50 61 L 18 61 Q 10 61 8 56 Z"
        fill={`url(#peak-grad-${id})`}
      />
      {/* Snowy top cap */}
      <path
        d="M 26 20 Q 34 11 42 20 L 45 25 Q 39 30 34 25 Q 29 30 23 25 Z"
        fill="#ffffff"
        opacity="0.92"
      />
      {/* Rosy cheeks */}
      <ellipse cx="22" cy="46" rx="4.2" ry="2.4" fill="#ff9bb8" opacity="0.65" />
      <ellipse cx="46" cy="46" rx="4.2" ry="2.4" fill="#ff9bb8" opacity="0.65" />
      {/* Mouse-tracking eyes */}
      <g className="animate-blink" style={{ transformOrigin: '34px 41px' }}>
        <g transform={`translate(${eye.x}, ${eye.y})`}>
          <circle cx="27" cy="40.5" r="3" fill="#231c3d" />
          <circle cx="41" cy="40.5" r="3" fill="#231c3d" />
          <circle cx="28" cy="39.3" r="1.1" fill="#ffffff" />
          <circle cx="42" cy="39.3" r="1.1" fill="#ffffff" />
        </g>
      </g>
      <path d="M 29.5 47 Q 34 51.5 38.5 47" fill="none" stroke="#231c3d" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

