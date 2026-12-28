import { motion } from 'framer-motion';

export const STUDY_STAGES = [
  'A seed is waiting',
  'It sprouted!',
  'Leaves are growing',
  'A strong little plant',
  'You grew a tree',
  'It’s blooming!',
  'Fruit time',
  'A wise owl moved in',
  'Superstar scholar!',
];

interface StudyTreeProps {
  hours: number;
  className?: string;
  animate?: boolean;
}

export function StudyTree({ hours, className = 'w-28 h-28', animate = true }: StudyTreeProps) {
  const h = Math.max(0, Math.min(8, Math.floor(hours)));

  return (
    <motion.svg
      key={animate ? h : undefined}
      initial={animate ? { scale: 0.85, opacity: 0.7 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 16 }}
      viewBox="0 0 100 100"
      className={className}
      aria-label={`Study tree stage ${h}: ${STUDY_STAGES[h]}`}
    >
      {/* Terracotta pot */}
      <path d="M28 80h44l-6 18H34z" fill="#c9785a" />
      <rect x="25" y="76" width="50" height="6" rx="3" fill="#d9896b" />

      {h < 1 ? (
        <ellipse cx="50" cy="73" rx="8" ry="5" fill="#7a5236" />
      ) : (
        <path
          d={`M50 77V${h < 4 ? 77 - h * 13 : 42}`}
          stroke="#7a5236"
          strokeWidth={h < 4 ? 3.5 : 8}
          strokeLinecap="round"
        />
      )}

      {h > 0 && h < 4 && (
        <>
          <circle cx="42" cy={77 - h * 13} r="6.5" fill="#6cc47c" />
          <circle cx="58" cy={77 - h * 13} r="6.5" fill="#6cc47c" />
        </>
      )}

      {h > 1 && h < 4 && (
        <>
          <circle cx="41" cy="64" r="7" fill="#59b56a" />
          <circle cx="59" cy="58" r="7.5" fill="#59b56a" />
        </>
      )}

      {h >= 4 && (
        <g fill="#5fbf86">
          <circle cx="50" cy="30" r="18" />
          <circle cx="33" cy="42" r="16" />
          <circle cx="67" cy="42" r="16" />
          <circle cx="50" cy="46" r="16" />
        </g>
      )}

      {h >= 5 && (
        <g fill="#ffb3d1">
          <circle cx="36" cy="32" r="4.5" />
          <circle cx="62" cy="28" r="4.5" />
          <circle cx="70" cy="48" r="4" />
          <circle cx="30" cy="50" r="4" />
        </g>
      )}

      {h >= 6 && (
        <g fill="#e8505b">
          <circle cx="48" cy="20" r="5" />
          <circle cx="55" cy="50" r="5" />
          <circle cx="26" cy="40" r="4.8" />
          <circle cx="74" cy="36" r="4.8" />
        </g>
      )}

      {h >= 7 && (
        <g>
          <ellipse cx="44" cy="46" rx="8.5" ry="10.5" fill="#a9784f" />
          <circle cx="41" cy="43" r="3" fill="#fff" />
          <circle cx="47" cy="43" r="3" fill="#fff" />
          <circle cx="41" cy="43" r="1.4" fill="#2d1a20" />
          <circle cx="47" cy="43" r="1.4" fill="#2d1a20" />
          <path d="M42 48h4l-2 4z" fill="#ffc94d" />
        </g>
      )}

      {h >= 8 && (
        <path
          d="M50 0l4 9 10 1-8 6 3 10-9-6-9 6 3-10-8-6 10-1z"
          fill="#ffd45c"
        />
      )}
    </motion.svg>
  );
}
