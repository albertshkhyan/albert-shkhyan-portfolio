import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  AnimatedCharacter,
  TRACK,
  type AnimatedCharacterHandle,
  type Clip,
  type MascotEvent,
} from '../../vendor/animatic/animatic-runtime.js';
import { GuideConfetti } from './GuideConfetti';
import { useBubblePlacement } from './useBubblePlacement';
import { exposeGuideDevHandle, type GuideMode } from './guideControls';
import { useAttention } from './useAttention';
import { useHoleDepth } from './useHoleDepth';
import { useSectionContext, type GuideContext } from './useSectionContext';

const ASSET_BASE = `${import.meta.env.BASE_URL}animatic/albert-guide/`;

/** Stage layout (stage units), kept in sync with public/animatic/albert-guide/state-machine.json. */
const STAGE = { width: 760, height: 600, charX: 390, charY: 10 };
/** Rig points in character units (from the animatic skeleton). */
const SHOULDER = { x: 102, y: 292 };
const FINGERTIP = { x: 116, y: 544 };
/** The cut-out arm reads well up to about this much rotation (the dock sits left of the button so
 *  the aim is a clear diagonal, about 30–35° on desktop). */
const MAX_AIM_DEG = 40;
/** Share of the aim taken by the upper arm; the rest bends the elbow. */
const UPPER_ARM_SHARE = 0.6;
/** States where the peek animation holds him lower in the hole (the bubble follows). */
const LOW_POSE = new Set(['Peeking', 'PeekGreeting', 'Ducking']);


interface GuideCharacterProps {
  /** "full": first visit (break in, point, wait). "peek": return visit (quick hello, ducks away). */
  mode: GuideMode;
  /** Receives the animation handle so the FAB can forward hover / click events. */
  handleRef: RefObject<AnimatedCharacterHandle | null>;
  /** The navigation button the guide looks and points at. */
  targetRef: RefObject<HTMLElement | null>;
  /** The visitor accepted the invitation (bubble link or character click). */
  onAccept: () => void;
  /** The guide has left the screen. */
  onGone: () => void;
  /** The visitor has seen the full introduction (later visits get the short peek). */
  onMet: () => void;
}

/**
 * Builds the "AimFab" overlay so the arm points at the real button position (the authored clip
 * holds the same channels; only the angle is measured here). Eyes and head turn come from useGaze.
 */
function buildAimClip(handle: AnimatedCharacterHandle, target: HTMLElement): Clip | null {
  const svg = handle.controller?.svg;
  const ctm = svg?.getScreenCTM();
  if (!svg || !ctm) return null;
  const r = target.getBoundingClientRect();
  if (r.width === 0) return null;
  const p = new DOMPoint(r.left + r.width / 2, r.top + r.height / 2).matrixTransform(ctm.inverse());
  const sx = STAGE.charX + SHOULDER.x;
  const sy = STAGE.charY + SHOULDER.y;
  const toTarget = (Math.atan2(p.x - sx, p.y - sy) * 180) / Math.PI;
  const bindArm = (Math.atan2(FINGERTIP.x - SHOULDER.x, FINGERTIP.y - SHOULDER.y) * 180) / Math.PI;
  // Screen rotation is clockwise-positive; a downward arm swings right with a negative angle.
  const rot = Math.max(-MAX_AIM_DEG, Math.min(4, -(toTarget - bindArm)));
  const hold = (v: number) => [
    { t: 0, v },
    { t: 1, v },
  ];
  return {
    name: 'AimFab',
    duration: 1,
    loop: true,
    additive: true,
    bones: {
      upper_arm_r: { rotation: hold(+(rot * UPPER_ARM_SHARE).toFixed(2)) },
      forearm_r: { rotation: hold(+(rot * (1 - UPPER_ARM_SHARE)).toFixed(2)) },
    },
    slots: {},
    events: [],
    meta: { generator: 'portfolio:aim', rot },
  };
}

export default function GuideCharacter({ mode, handleRef, targetRef, onAccept, onGone, onMet }: GuideCharacterProps) {
  const [state, setState] = useState<string>('Hidden');
  const [confettiKey, setConfettiKey] = useState(0);
  const stateRef = useRef(state);
  const stageRef = useRef<HTMLDivElement>(null);
  useAttention(handleRef, targetRef, stateRef);
  useBubblePlacement(stageRef);
  useHoleDepth(stageRef);
  useEffect(() => exposeGuideDevHandle(() => handleRef.current), [handleRef]);

  const aim = useCallback(() => {
    const handle = handleRef.current;
    const target = targetRef.current;
    const controller = handle?.controller;
    if (!handle || !target || !controller) return;
    const clip = buildAimClip(handle, target);
    if (!clip) return;
    controller.player.addClip(clip);
    // Re-apply if the overlay is already showing so a resize re-aims smoothly.
    if (controller.player.mixer.current(TRACK.overlay)?.clip === 'AimFab') {
      controller.player.mixer.play(TRACK.overlay, 'AimFab', { mix: 0.3 });
    }
  }, [handleRef, targetRef]);
  useEffect(() => {
    let frame = 0;
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(aim);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
    };
  }, [aim]);

  const onEvent = useCallback(
    (e: MascotEvent) => {
      if (e.type === 'ready') aim();
      if (e.type === 'state') {
        stateRef.current = e.state;
        setState(e.state);
        // Measure again just before he starts pointing (layout may have settled since load).
        if (e.state === 'Emerging') aim();
        if (e.state === 'Pointing') {
          onMet();
          // Woken up (or arrived) with the mouse already on the button: go straight to excited.
          if (targetRef.current?.matches(':hover')) queueMicrotask(() => handleRef.current?.send('FAB_HOVER'));
        }
      }
      if (e.type === 'app' && e.name === 'guide:celebrate') {
        setConfettiKey((k) => k + 1);
        onAccept();
      }
      if (e.type === 'app' && e.name === 'guide:gone') onGone();
    },
    [aim, onAccept, onGone, onMet, handleRef, targetRef],
  );

  // Section-aware lines while he waits (full mode only; the state machine ignores them when busy).
  const say = useCallback(
    (ctx: GuideContext) => handleRef.current?.send(`CTX_${ctx.toUpperCase()}`) ?? false,
    [handleRef],
  );
  useSectionContext(mode === 'full', say);

  return (
    <div
      ref={stageRef}
      className="guide-stage relative"
      data-guide-state={state}
      data-pose={LOW_POSE.has(state) ? 'low' : undefined}
    >
      <AnimatedCharacter
        ref={handleRef}
        character={`${ASSET_BASE}character.json`}
        stateMachine={`${ASSET_BASE}state-machine.json`}
        initialState={mode === 'peek' ? 'PeekHidden' : 'Hidden'}
        cursorTracking={false}
        onEvent={onEvent}
      />
      <AnimatePresence>
        {confettiKey > 0 && (
          <GuideConfetti
            key={confettiKey}
            seed={confettiKey}
            // chest of the character, as a fraction of the stage
            originX={(STAGE.charX + 200) / STAGE.width}
            originY={(STAGE.charY + 330) / STAGE.height}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
