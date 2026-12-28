import { useEffect, useState } from 'react';

interface EyeOffset {
  x: number;
  y: number;
}

const listeners = new Set<(pos: { x: number; y: number }) => void>();
let lastPos = { x: typeof window !== 'undefined' ? window.innerWidth / 2 : 500, y: typeof window !== 'undefined' ? window.innerHeight / 2 : 300 };
let attached = false;

function handleMove(e: PointerEvent) {
  lastPos = { x: e.clientX, y: e.clientY };
  listeners.forEach((cb) => cb(lastPos));
}

function subscribe(cb: (pos: { x: number; y: number }) => void): () => void {
  if (typeof window !== 'undefined' && !attached) {
    window.addEventListener('pointermove', handleMove, { passive: true });
    attached = true;
  }
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && attached && typeof window !== 'undefined') {
      window.removeEventListener('pointermove', handleMove);
      attached = false;
    }
  };
}

/** Smoothly maps pointer position relative to viewport into tiny pupil offsets */
export function useMouseEyeOffset(maxShift = 2.6): EyeOffset {
  const [offset, setOffset] = useState<EyeOffset>({ x: 0, y: 0 });

  useEffect(() => {
    let raf = 0;
    const unsub = subscribe((pos) => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        const nx = (pos.x / w) * 2 - 1;
        const ny = (pos.y / h) * 2 - 1;
        setOffset({
          x: Math.max(-maxShift, Math.min(maxShift, nx * maxShift)),
          y: Math.max(-maxShift, Math.min(maxShift, ny * maxShift)),
        });
      });
    });
    return () => {
      unsub();
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [maxShift]);

  return offset;
}
