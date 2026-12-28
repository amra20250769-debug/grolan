interface AutumnTimerTreeProps {
  /** Progress from 0 (just started) to 1 (finished) */
  progress: number;
  running: boolean;
  finished?: boolean;
  className?: string;
}

const CANOPY_CLUSTERS = [
  // Lower / inner canopy (appears first around 0.25)
  { cx: 58, cy: 74, r: 13, fill: '#ea580c', threshold: 0.22 },
  { cx: 102, cy: 74, r: 13, fill: '#d97706', threshold: 0.26 },
  { cx: 80, cy: 68, r: 15, fill: '#f59e0b', threshold: 0.3 },
  // Mid canopy (0.38 - 0.62)
  { cx: 46, cy: 60, r: 13, fill: '#dc2626', threshold: 0.38 },
  { cx: 114, cy: 60, r: 13, fill: '#ea580c', threshold: 0.44 },
  { cx: 66, cy: 52, r: 15, fill: '#f97316', threshold: 0.5 },
  { cx: 94, cy: 52, r: 15, fill: '#fbbf24', threshold: 0.56 },
  // Crown canopy (0.64 - 0.92)
  { cx: 80, cy: 40, r: 16, fill: '#e11d48', threshold: 0.64 },
  { cx: 55, cy: 42, r: 12, fill: '#f59e0b', threshold: 0.72 },
  { cx: 105, cy: 42, r: 12, fill: '#c2410c', threshold: 0.78 },
  { cx: 80, cy: 27, r: 12, fill: '#fb923c', threshold: 0.86 },
  { cx: 68, cy: 33, r: 9, fill: '#fde047', threshold: 0.92 },
];

const FALLING_LEAVES = [
  { x: 52, y: 60, color: '#f97316', delay: '0s' },
  { x: 78, y: 48, color: '#dc2626', delay: '0.7s' },
  { x: 104, y: 58, color: '#fbbf24', delay: '1.4s' },
  { x: 64, y: 54, color: '#ea580c', delay: '2.1s' },
  { x: 94, y: 52, color: '#e11d48', delay: '2.7s' },
];

export function AutumnTimerTree({
  progress,
  running,
  finished = false,
  className = '',
}: AutumnTimerTreeProps) {
  const p = Math.max(0, Math.min(1, finished ? 1 : progress));
  const trunkHeight = 36 + p * 34; // 36px sprout -> 70px full trunk
  const branchProgress = Math.max(0, Math.min(1, (p - 0.12) / 0.25));
  const groundLeaves = Math.floor(p * 7);

  return (
    <svg
      viewBox="0 0 160 132"
      className={`select-none overflow-visible ${className}`}
      role="img"
      aria-label={`Growing autumn tree at ${Math.round(p * 100)}%`}
    >
      {/* Soft warm autumn halo behind canopy */}
      <circle
        cx="80"
        cy="60"
        r={24 + p * 32}
        fill="#fef3c7"
        opacity={0.18 + p * 0.28}
        style={{ transition: 'r 450ms ease, opacity 450ms ease' }}
      />

      {/* Cozy soil mound */}
      <ellipse cx="80" cy="116" rx="46" ry="10" fill="#a16207" opacity="0.22" />
      <path d="M 42 118 Q 80 102 118 118 Z" fill="#7c4a2d" />
      <path d="M 48 118 Q 80 106 112 118 Z" fill="#9a6b4b" />

      {/* Fallen autumn leaves gathered on soil */}
      {[
        { cx: 56, cy: 113, fill: '#ea580c' },
        { cx: 66, cy: 115, fill: '#fbbf24' },
        { cx: 94, cy: 115, fill: '#dc2626' },
        { cx: 104, cy: 113, fill: '#f97316' },
        { cx: 74, cy: 116, fill: '#c2410c' },
        { cx: 86, cy: 116, fill: '#f59e0b' },
        { cx: 48, cy: 116, fill: '#e11d48' },
      ]
        .slice(0, groundLeaves)
        .map((lf, idx) => (
          <ellipse key={idx} cx={lf.cx} cy={lf.cy} rx="3.8" ry="1.9" fill={lf.fill} />
        ))}

      {/* Growing Trunk */}
      <path
        d={`M 75 113 Q 78 ${113 - trunkHeight * 0.5} 78 ${113 - trunkHeight} L 82 ${113 - trunkHeight} Q 82 ${113 - trunkHeight * 0.5} 85 113 Z`}
        fill="#6b3e26"
        style={{ transition: 'd 450ms ease' }}
      />

      {/* Side Branches */}
      {branchProgress > 0 && (
        <g
          stroke="#6b3e26"
          strokeWidth="3.8"
          strokeLinecap="round"
          opacity={branchProgress}
          style={{ transition: 'opacity 400ms ease' }}
        >
          <path d={`M 78 86 L ${78 - 22 * branchProgress} ${86 - 16 * branchProgress}`} />
          <path d={`M 82 82 L ${82 + 23 * branchProgress} ${82 - 17 * branchProgress}`} />
          <path d={`M 79 68 L ${79 - 18 * branchProgress} ${68 - 18 * branchProgress}`} />
          <path d={`M 81 66 L ${81 + 19 * branchProgress} ${66 - 19 * branchProgress}`} />
        </g>
      )}

      {/* Initial sprout leaves when timer starts */}
      {p < 0.25 && (
        <g fill="#f59e0b">
          <ellipse cx="73" cy={111 - trunkHeight} rx="6" ry="3.2" transform={`rotate(-28 73 ${111 - trunkHeight})`} />
          <ellipse cx="87" cy={111 - trunkHeight} rx="6" ry="3.2" transform={`rotate(28 87 ${111 - trunkHeight})`} />
        </g>
      )}

      {/* Progressive Golden / Amber / Crimson Autumn Leaf Canopy */}
      {CANOPY_CLUSTERS.map((c, idx) => {
        const localScale = Math.max(0, Math.min(1, (p - c.threshold) / 0.14));
        if (localScale <= 0) return null;
        return (
          <circle
            key={idx}
            cx={c.cx}
            cy={c.cy}
            r={c.r * localScale}
            fill={c.fill}
            opacity="0.93"
            style={{
              transition: 'r 450ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        );
      })}

      {/* Specular leaf highlights for plush tactile clay depth */}
      {p > 0.55 && (
        <g fill="#fef08a" opacity="0.45">
          <circle cx="75" cy="36" r="4" />
          <circle cx="92" cy="48" r="3.5" />
          <circle cx="62" cy="50" r="3" />
        </g>
      )}

      {/* Gently falling leaves while finishing / finished */}
      {(running && p > 0.45) || finished ? (
        <g>
          {FALLING_LEAVES.map((lf, idx) => (
            <ellipse
              key={idx}
              cx={lf.x}
              cy={lf.y}
              rx="3.8"
              ry="2"
              fill={lf.color}
              className="animate-leaf-fall"
              style={{ animationDelay: lf.delay }}
            />
          ))}
        </g>
      ) : null}
    </svg>
  );
}
