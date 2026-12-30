import confetti from 'canvas-confetti';

const POP_COLORS = ['#48B8F0', '#75DC82', '#FCF56A', '#FA4B00', '#FFA538', '#FCC5DF', '#D3D14D'];

function isReducedMotion() {
  if (typeof window === 'undefined') return true;
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.dataset.reducedMotion === 'true'
  );
}

// Celebratory dual-cannon pop for Wishlist completion, AI Plan save, and album creation
export function fireCelebration() {
  if (isReducedMotion()) return;
  confetti({
    particleCount: 42,
    angle: 62,
    spread: 60,
    origin: { x: 0.18, y: 0.65 },
    colors: POP_COLORS,
    ticks: 160,
    scalar: 1.05,
  });
  confetti({
    particleCount: 42,
    angle: 118,
    spread: 60,
    origin: { x: 0.82, y: 0.65 },
    colors: POP_COLORS,
    ticks: 160,
    scalar: 1.05,
  });
}

// Snappy center ink-stamp pop when redeeming a Bestie Coupon
export function fireStampPop() {
  if (isReducedMotion()) return;
  confetti({
    particleCount: 54,
    spread: 78,
    startVelocity: 34,
    origin: { x: 0.5, y: 0.52 },
    colors: POP_COLORS,
    ticks: 140,
    scalar: 1,
  });
}

// Lighter joyful sparkle for sealing an envelope or saving profile
export function fireSoftPop() {
  if (isReducedMotion()) return;
  confetti({
    particleCount: 28,
    spread: 58,
    startVelocity: 26,
    origin: { x: 0.5, y: 0.6 },
    colors: POP_COLORS,
    ticks: 120,
    scalar: 0.9,
  });
}
