import { useEffect, type RefObject } from 'react';
import type { AnimatedCharacterHandle } from '../../vendor/animatic/animatic-runtime.js';

/** Point between his eyes, in stage units (character offset + rig eye centre). */
const EYES = { x: 390 + 238, y: 10 + 200 };
/** Targets closer than this (CSS px) still get a full-strength glance. */
const NEAR_PX = 260;
/** The cursor counts as "at the button" inside this radius (CSS px). */
const FAB_RADIUS_PX = 90;
/** Lean-in starts when the cursor is this close to the button, and is full at LEAN_FULL_PX. */
const LEAN_START_PX = 280;
const LEAN_FULL_PX = 70;
/** Moving the mouse this close to him (CSS px around the stage) wakes him from calm mode. */
const WAKE_MARGIN_PX = 120;
/** Mixer track for the LeanIn pose (above the runtime's own tracks 0–5). */
const LEAN_TRACK = 6;

type Gaze = 'cursor' | 'fab' | 'card' | 'clip';

/**
 * What he looks at in each state:
 * - fab: while pointing or talking about the button (or rising back up).
 * - cursor: while waiting or resting (falls back to the button when there is no mouse).
 * - card: while the world cards are open: the card under the pointer / focus, else the cursor.
 * - clip: the animation drives the eyes (entrances, celebrations, exits, sinking down).
 */
const GAZE: Record<string, Gaze> = {
  Pointing: 'fab',
  Nudging: 'fab',
  Say_experience: 'fab',
  Say_projects: 'fab',
  Say_skills: 'fab',
  Say_end: 'fab',
  Rising: 'fab',
  Waiting: 'cursor',
  WaitingMore: 'cursor',
  WaitingLast: 'cursor',
  BeingPlayful: 'cursor',
  Hyped: 'cursor',
  Resting: 'cursor',
  RestingB: 'cursor',
  RestSay_experience: 'cursor',
  RestSay_projects: 'cursor',
  RestSay_skills: 'cursor',
  RestSay_end: 'cursor',
  WelcomeBack: 'cursor',
  MaybeLater: 'cursor',
  PeekGreeting: 'cursor',
  Presenting: 'card',
  Browsing: 'card',
  Say_solar: 'card',
  Say_anime: 'card',
};

/** States where he leans toward the button as the cursor approaches it. */
const LEAN_STATES = new Set([
  'Pointing',
  'Nudging',
  'Waiting',
  'WaitingMore',
  'WaitingLast',
  'BeingPlayful',
  'Hyped',
  'Say_experience',
  'Say_projects',
  'Say_skills',
  'Say_end',
]);

/** Calm mode: a mouse move near him or the button wakes him up. */
const SLEEPY_STATES = new Set(['Settling', 'Resting', 'RestingB', 'RestLook', 'RestHello']);

const clamp = (v: number, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, v));

/**
 * Pointer-driven attention:
 * - eyes (and a little head turn) follow the mouse while he waits, and go to the button while he
 *   points at it (the runtime's damped look-at, so switching targets eases instead of snapping);
 * - he leans in, eyebrows up, as the cursor approaches the button (LeanIn pose, weight by distance);
 * - in calm mode, moving the mouse near him or the button sends WAKE.
 */
export function useAttention(
  handleRef: RefObject<AnimatedCharacterHandle | null>,
  targetRef: RefObject<HTMLElement | null>,
  stateRef: RefObject<string>,
  lookRef?: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
    let pointer: { x: number; y: number } | null = null;

    const fabCenter = () => {
      const r = targetRef.current?.getBoundingClientRect();
      return r && r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointer = { x: e.clientX, y: e.clientY };
      const handle = handleRef.current;
      if (!handle || !SLEEPY_STATES.has(stateRef.current)) return;
      const stage = handle.controller?.svg.getBoundingClientRect();
      const fab = fabCenter();
      const nearStage =
        !!stage &&
        pointer.x > stage.left - WAKE_MARGIN_PX &&
        pointer.x < stage.right + WAKE_MARGIN_PX &&
        pointer.y > stage.top - WAKE_MARGIN_PX &&
        pointer.y < stage.bottom + WAKE_MARGIN_PX;
      const nearFab = !!fab && Math.hypot(pointer.x - fab.x, pointer.y - fab.y) < LEAN_START_PX;
      if (nearStage || nearFab) handle.send('WAKE');
    };
    const onLeave = () => {
      pointer = null;
    };
    if (finePointer) {
      window.addEventListener('pointermove', onMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);
      window.addEventListener('blur', onLeave);
    }

    let frame = 0;
    let last = performance.now();
    let lean = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const controller = handleRef.current?.controller;
      if (!controller || document.hidden) return;
      const state = stateRef.current;
      const fab = fabCenter();

      // Lean-in, smoothed so it eases in and out.
      const { mixer } = controller.player;
      if (mixer.has('LeanIn') && mixer.current(LEAN_TRACK)?.clip !== 'LeanIn') {
        mixer.play(LEAN_TRACK, 'LeanIn', { mix: 0, weight: 0 });
      }
      let leanTarget = 0;
      if (pointer && fab && LEAN_STATES.has(state)) {
        const dist = Math.hypot(pointer.x - fab.x, pointer.y - fab.y);
        leanTarget = clamp((LEAN_START_PX - dist) / (LEAN_START_PX - LEAN_FULL_PX), 0, 1);
      }
      lean += (leanTarget - lean) * (1 - Math.exp(-dt * 7));
      mixer.setWeight(LEAN_TRACK, lean < 0.001 ? 0 : lean);

      // Gaze.
      const mode = GAZE[state] ?? 'clip';
      const ctm = controller.svg.getScreenCTM();
      if (mode === 'clip' || !ctm) {
        controller.player.lookAt(null);
        return;
      }
      const eyes = new DOMPoint(EYES.x, EYES.y).matrixTransform(ctm);
      const card = mode === 'card' ? lookRef?.current?.getBoundingClientRect() : undefined;
      let target =
        card && card.width > 0
          ? { x: card.left + card.width / 2, y: card.top + card.height / 2 }
          : mode !== 'fab' && pointer
            ? pointer
            : fab;
      // Near the button the mouse and the button are the same thing to him.
      if (target === pointer && fab && pointer && Math.hypot(pointer.x - fab.x, pointer.y - fab.y) < FAB_RADIUS_PX) {
        target = fab;
      }
      if (!target) {
        controller.player.lookAt(null);
        return;
      }
      const dx = target.x - eyes.x;
      const dy = target.y - eyes.y;
      const d = Math.max(NEAR_PX, Math.hypot(dx, dy));
      controller.player.lookAt({ x: clamp((dx / d) * 1.3), y: clamp(dy / d) });
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
    };
  }, [handleRef, targetRef, stateRef, lookRef]);
}
