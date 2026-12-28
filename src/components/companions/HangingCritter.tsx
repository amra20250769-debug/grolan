import { useState } from 'react';
import { PageId } from '../../types/planner';

type CritterKind = 'cat' | 'bunny' | 'frog' | 'bear';

const PAGE_CRITTER: Record<PageId, { kind: CritterKind; color: string }> = {
  today: { kind: 'cat', color: '#ffb37a' },
  calendar: { kind: 'bunny', color: '#ffc4dc' },
  health: { kind: 'frog', color: '#9bdc8a' },
  plans: { kind: 'bear', color: '#c99a72' },
  money: { kind: 'cat', color: '#ffd45c' },
  study: { kind: 'bear', color: '#b7bcc9' },
  archive: { kind: 'bunny', color: '#cbb7ff' },
  helper: { kind: 'frog', color: '#8fd8ff' },
  library: { kind: 'cat', color: '#d4a68d' },
  family: { kind: 'bunny', color: '#ffd45c' },
  year: { kind: 'cat', color: '#a8e6df' },
  journal: { kind: 'frog', color: '#c5e88a' },
};

export function HangingCritter({ page }: { page: PageId }) {
  const [bouncing, setBouncing] = useState(false);
  const { kind, color } = PAGE_CRITTER[page];

  const handleSwing = () => {
    setBouncing(true);
    window.setTimeout(() => setBouncing(false), 1100);
  };

  return (
    <button
      type="button"
      onClick={handleSwing}
      aria-label="Swing corner companion"
      title="Tap to give me a swing!"
      className="fixed top-16 right-4 z-20 w-14 h-24 hidden lg:block cursor-pointer focus:outline-none animate-swing"
      style={{
        transformOrigin: '50% 0',
        transition: bouncing ? 'transform 0.35s cubic-bezier(0.2, 1.8, 0.4, 1)' : undefined,
        transform: bouncing ? 'rotate(26deg)' : undefined,
      }}
    >
      <svg viewBox="0 0 100 160" className="w-full h-full drop-shadow-md" aria-hidden="true">
        <path d="M50 0V42" stroke="#7a5a4a" strokeWidth="2.5" />
        <ellipse cx="50" cy="68" rx="20" ry="24" fill={color} />
        <path
          d="M38 58Q34 36 47 38M62 58Q66 36 53 38"
          fill="none"
          stroke={color}
          strokeWidth="9"
          strokeLinecap="round"
        />
        {kind === 'cat' && (
          <>
            <path d="M22 98L18 68l26 14zM78 98l4-30-26 14z" fill={color} />
          </>
        )}
        {kind === 'bear' && (
          <>
            <circle cx="25" cy="88" r="11" fill={color} />
            <circle cx="75" cy="88" r="11" fill={color} />
          </>
        )}
        {kind === 'frog' && (
          <>
            <circle cx="36" cy="84" r="11" fill={color} />
            <circle cx="64" cy="84" r="11" fill={color} />
          </>
        )}
        <circle cx="50" cy="108" r="30" fill={color} />
        {kind === 'bunny' && (
          <>
            <ellipse cx="36" cy="132" rx="9" ry="22" fill={color} />
            <ellipse cx="64" cy="132" rx="9" ry="22" fill={color} />
          </>
        )}
        <g fill="#2d1a20">
          <circle cx="39" cy="106" r="4.5" />
          <circle cx="61" cy="106" r="4.5" />
        </g>
        <g fill="#fff">
          <circle cx="40.5" cy="104" r="1.6" />
          <circle cx="62.5" cy="104" r="1.6" />
        </g>
        <g fill="#e0526a" opacity="0.4">
          <circle cx="30" cy="116" r="5" />
          <circle cx="70" cy="116" r="5" />
        </g>
        <path d="M43 117q7 7 14 0" fill="none" stroke="#2d1a20" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </button>
  );
}
