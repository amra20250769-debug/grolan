const CONFETTI_COLORS = ['#ffd45c', '#ff8fb8', '#7fd8c4', '#8fb8ff', '#a58bff', '#ff9a4d'];

export function launchConfetti(count: number = 56): void {
  if (typeof document === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  for (let i = 0; i < count; i++) {
    const el = document.createElement('i');
    el.setAttribute('aria-hidden', 'true');
    const left = Math.random() * 100;
    const duration = 2 + Math.random() * 1.8;
    const delay = Math.random() * 0.45;
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    el.style.cssText = `
      position: fixed;
      top: -16px;
      left: ${left}%;
      width: 8px;
      height: 13px;
      border-radius: 3px;
      background: ${color};
      pointer-events: none;
      z-index: 60;
      animation: grolan-confetti-fall ${duration}s linear ${delay}s forwards;
    `;
    document.body.appendChild(el);
    window.setTimeout(() => el.remove(), (duration + delay + 0.3) * 1000);
  }
}
