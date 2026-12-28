import { ReactNode, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { playChime } from '../../lib/sound';
import { usePlanner } from '../../context/PlannerContext';

const REACTIONS = ['Hi!', 'Boop!', 'Yay!', 'Hehe!', 'Let’s go!', 'Nice!', 'Purr~'];

interface InteractiveBuddyProps {
  children: ReactNode;
  reactions?: string[];
  messages?: string[];
  className?: string;
  label?: string;
}

/** Wraps any page header mascot so clicking pops/squishes it, plays a clay pop, and shows a cute emote bubble */
export function InteractiveBuddy({
  children,
  reactions,
  messages,
  className = '',
  label = 'Say hi to buddy',
}: InteractiveBuddyProps) {
  const { data } = usePlanner();
  const [popping, setPopping] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const pool = messages && messages.length > 0 ? messages : reactions || REACTIONS;

  const handleClick = () => {
    setPopping(false);
    // Restart animation cleanly on rapid clicks
    window.requestAnimationFrame(() => setPopping(true));
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setBubble(pick);
    playChime('pop', data.settings.soundEnabled);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setPopping(false);
      setBubble(null);
    }, 1100);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      className={`relative inline-flex items-center justify-center cursor-pointer focus:outline-none select-none transition-transform hover:scale-105 ${className}`}
    >
      <div className={popping ? 'animate-buddy-pop' : ''}>{children}</div>
      <AnimatePresence>
        {bubble && (
          <motion.span
            initial={{ opacity: 0, y: 6, scale: 0.7 }}
            animate={{ opacity: 1, y: -14, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.85 }}
            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
            className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap z-50 bg-[#18181b] text-white shadow-md"
          >
            {bubble}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
