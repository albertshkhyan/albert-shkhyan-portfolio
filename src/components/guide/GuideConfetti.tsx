import { useMemo } from 'react';
import { motion } from 'framer-motion';

const COLORS = ['#1a73e8', '#fbbc04', '#ea4c89', '#34a853', '#8ab4f8', '#ffffff'];
const PIECES = 22;

/** Small deterministic PRNG (mulberry32), so a burst is a pure function of its seed. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makePieces(seed: number) {
  const rnd = seeded(seed * 7919 + 17);
  return Array.from({ length: PIECES }, (_, i) => {
    // Fan upward (−160°…−20°) with a little jitter so bursts differ.
    const angle = ((-160 + (140 * i) / (PIECES - 1) + (rnd() - 0.5) * 14) * Math.PI) / 180;
    const speed = 55 + rnd() * 55;
    return {
      color: COLORS[i % COLORS.length],
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed,
      fall: 70 + rnd() * 50,
      spin: (rnd() - 0.5) * 720,
      w: 4 + rnd() * 3,
      round: i % 3 === 0,
      delay: rnd() * 0.08,
    };
  });
}

interface GuideConfettiProps {
  /** Burst origin as a fraction (0–1) of the parent box. */
  originX: number;
  originY: number;
  /** Varies the burst between celebrations. */
  seed: number;
}

/** Small one-shot confetti burst for the guide's celebration. Decorative only. */
export function GuideConfetti({ originX, originY, seed }: GuideConfettiProps) {
  const pieces = useMemo(() => makePieces(seed), [seed]);

  return (
    <motion.div
      className="pointer-events-none absolute inset-0"
      aria-hidden
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className="absolute block"
          style={{
            left: `${originX * 100}%`,
            top: `${originY * 100}%`,
            width: p.w,
            height: p.round ? p.w : p.w * 1.8,
            borderRadius: p.round ? '50%' : 1,
            background: p.color,
            boxShadow: p.color === '#ffffff' ? '0 0 0 1px rgba(15,23,42,.15)' : undefined,
          }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 0.6 }}
          animate={{
            x: [0, p.dx, p.dx * 1.25],
            y: [0, p.dy, p.dy + p.fall],
            rotate: p.spin,
            opacity: [1, 1, 0],
            scale: [0.6, 1, 0.9],
          }}
          transition={{ duration: 1.25, delay: p.delay, times: [0, 0.38, 1], ease: ['easeOut', 'easeIn'] }}
        />
      ))}
    </motion.div>
  );
}
