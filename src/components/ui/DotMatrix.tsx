import { useMemo } from 'react';

const GLYPHS: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['01110', '10001', '00001', '00110', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ':': ['00', '00', '10', '00', '10', '00', '00'],
  '.': ['00', '00', '00', '00', '00', '00', '10'],
  '-': ['000', '000', '000', '111', '000', '000', '000'],
  '$': ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  ' ': ['00', '00', '00', '00', '00', '00', '00'],
};

interface DotMatrixProps {
  value: string | number;
  dotSize?: number;
  gap?: number;
  color?: string;
  ghostColor?: string;
  showGhost?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function DotMatrix({
  value,
  dotSize = 4.2,
  gap = 2.4,
  color = 'currentColor',
  ghostColor = 'rgba(0,0,0,0.06)',
  showGhost = false,
  className = '',
  ariaLabel,
}: DotMatrixProps) {
  const str = String(value);

  const layout = useMemo(() => {
    const pitch = dotSize + gap;
    let cursorX = 0;
    const dots: { x: number; y: number; active: boolean; key: string }[] = [];

    str.split('').forEach((ch, ci) => {
      const grid = GLYPHS[ch] || GLYPHS[' '];
      const cols = grid[0].length;
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < cols; c++) {
          const active = grid[r][c] === '1';
          if (active || showGhost) {
            dots.push({
              x: cursorX + c * pitch + dotSize / 2,
              y: r * pitch + dotSize / 2,
              active,
              key: `${ci}-${r}-${c}`,
            });
          }
        }
      }
      cursorX += cols * pitch + gap * 3.4;
    });

    const width = Math.max(dotSize, cursorX - gap * 3.4);
    const height = 7 * pitch - gap;
    return { dots, width, height };
  }, [str, dotSize, gap, showGhost]);

  return (
    <svg
      width={layout.width}
      height={layout.height}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      className={`inline-block shrink-0 ${className}`}
      role="img"
      aria-label={ariaLabel || str}
    >
      {layout.dots.map((d) => (
        <circle
          key={d.key}
          cx={d.x}
          cy={d.y}
          r={dotSize / 2}
          fill={d.active ? color : ghostColor}
        />
      ))}
    </svg>
  );
}
