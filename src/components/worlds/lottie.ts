import { useEffect, useRef, useState } from 'react';
import type { AnimationItem } from 'lottie-web';

/**
 * Lazy Lottie for the world menu: the player (lottie-web light, SVG only) and the JSON files
 * (public/worlds/lottie/) load on first intent to open the menu, never with the page.
 * Reduced motion never loads them.
 */

type LottiePlayer = typeof import('lottie-web/build/player/lottie_light').default;
export type MotionName = 'portal-ring' | 'select-burst' | 'menu-open';
type LottieJson = Record<string, unknown>;

const MOTION_URL = `${import.meta.env.BASE_URL}worlds/lottie/`;
const MOTIONS: MotionName[] = ['menu-open', 'portal-ring', 'select-burst'];

let playerPromise: Promise<LottiePlayer> | null = null;
const dataCache = new Map<MotionName, Promise<LottieJson>>();

function loadPlayer(): Promise<LottiePlayer> {
  playerPromise ??= import('lottie-web/build/player/lottie_light').then((m) => m.default);
  playerPromise.catch(() => {
    playerPromise = null;
  });
  return playerPromise;
}

function loadMotion(name: MotionName): Promise<LottieJson> {
  let p = dataCache.get(name);
  if (!p) {
    p = fetch(`${MOTION_URL}${name}.json`).then((r) => {
      if (!r.ok) throw new Error(`${name}: ${r.status}`);
      return r.json() as Promise<LottieJson>;
    });
    p.catch(() => dataCache.delete(name));
    dataCache.set(name, p);
  }
  return p;
}

/** Warm the player and the files (on hover / focus / touch of the button). */
export function preloadWorldMotion() {
  loadPlayer().catch(() => {});
  for (const name of MOTIONS) loadMotion(name).catch(() => {});
}

// ----- Recolouring: the files are authored in one accent (#5b9cf4), each world swaps it. -----

const AUTHORED = [91 / 255, 156 / 255, 244 / 255];
const near = (a: unknown, b: number) => typeof a === 'number' && Math.abs(a - b) < 0.02;

function hexToUnit(hex: string): number[] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round((v / 255) * 1000) / 1000);
}

type Prop = { a?: number; k?: unknown };

function eachValue(prop: Prop, fn: (values: number[]) => void) {
  if (!Array.isArray(prop.k)) return;
  if (prop.a) {
    for (const kf of prop.k as { s?: number[]; e?: number[] }[]) {
      if (Array.isArray(kf?.s)) fn(kf.s);
      if (Array.isArray(kf?.e)) fn(kf.e);
    }
  } else {
    fn(prop.k as number[]);
  }
}

function recolor(data: LottieJson, accent: string): LottieJson {
  if (accent.toLowerCase() === '#5b9cf4') return data;
  const to = hexToUnit(accent);
  const swap = (v: number[], at: number) => {
    if (near(v[at], AUTHORED[0]) && near(v[at + 1], AUTHORED[1]) && near(v[at + 2], AUTHORED[2])) {
      v[at] = to[0];
      v[at + 1] = to[1];
      v[at + 2] = to[2];
    }
  };
  const walk = (node: unknown) => {
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (!node || typeof node !== 'object') return;
    for (const [key, val] of Object.entries(node as Record<string, unknown>)) {
      if (key === 'c' && val && typeof val === 'object' && 'k' in val) {
        eachValue(val as Prop, (v) => swap(v, 0));
      } else if (key === 'g' && val && typeof val === 'object' && 'p' in val && 'k' in val) {
        const stops = (val as { p: number }).p;
        eachValue((val as { k: Prop }).k, (v) => {
          for (let i = 0; i < stops; i++) swap(v, i * 4 + 1);
        });
      } else if (key === 'slots' && val && typeof val === 'object') {
        for (const slot of Object.values(val as Record<string, { p?: Prop }>)) {
          if (slot?.p) eachValue(slot.p, (v) => swap(v, 0));
        }
      } else {
        walk(val);
      }
    }
  };
  walk(data);
  return data;
}

interface LottieOptions {
  name: MotionName;
  accent?: string;
  loop?: boolean;
  /** false: nothing loads (reduced motion). */
  enabled?: boolean;
  speed?: number;
  preserveAspectRatio?: string;
  /** Skip the animation if it is not ready this many ms after mount (a late flourish looks broken). */
  maxDelayMs?: number;
  onComplete?: () => void;
}

/** Mounts a Lottie animation into the returned container. `ready` turns true once it is drawn. */
export function useLottie({
  name,
  accent = '#5b9cf4',
  loop = false,
  enabled = true,
  speed = 1,
  preserveAspectRatio = 'xMidYMid meet',
  maxDelayMs,
  onComplete,
}: LottieOptions) {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<AnimationItem | null>(null);
  const onCompleteRef = useRef(onComplete);
  const speedRef = useRef(speed);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
    speedRef.current = speed;
    animRef.current?.setSpeed(speed);
  });

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let anim: AnimationItem | null = null;
    const started = performance.now();
    Promise.all([loadPlayer(), loadMotion(name)])
      .then(([lottie, data]) => {
        const container = containerRef.current;
        if (cancelled || !container) return;
        if (maxDelayMs !== undefined && performance.now() - started > maxDelayMs) return;
        anim = lottie.loadAnimation({
          container,
          renderer: 'svg',
          loop,
          autoplay: true,
          animationData: recolor(structuredClone(data), accent),
          rendererSettings: { preserveAspectRatio },
        });
        anim.setSpeed(speedRef.current);
        anim.addEventListener('complete', () => onCompleteRef.current?.());
        anim.addEventListener('DOMLoaded', () => {
          if (!cancelled) setReady(true);
        });
        animRef.current = anim;
      })
      .catch(() => {
        // Missing file or offline: the static fallback stays.
      });
    return () => {
      cancelled = true;
      anim?.destroy();
      animRef.current = null;
    };
  }, [name, accent, loop, enabled, preserveAspectRatio, maxDelayMs]);

  return { containerRef, ready };
}
