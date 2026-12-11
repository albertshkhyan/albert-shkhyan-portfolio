// Types for the parts of the bundled Animatic runtime this app uses.
import type { CSSProperties, ForwardRefExoticComponent, RefAttributes } from 'react';

export type MascotEvent =
  | { type: 'state'; state: string; from: string | null; event: string | null }
  | { type: 'app'; name: string }
  | { type: 'link'; id: string }
  | { type: 'dialogue'; id: string; phase: 'start' | 'end' }
  | { type: 'ready' };

type Ease = 'linear' | 'step' | 'easeIn' | 'easeOut' | 'easeInOut' | 'sineInOut' | 'backOut' | 'backIn' | 'elasticOut';
type Key = { t: number; v: number; ease?: Ease };

export interface Clip {
  name: string;
  duration: number;
  loop: boolean;
  additive?: boolean;
  bones: Record<string, Partial<Record<'rotation' | 'x' | 'y' | 'scaleX' | 'scaleY', Key[]>>>;
  // Clips added at runtime skip schema parsing, so these must be present (empty is fine).
  slots: Record<string, { attachment?: { t: number; attachment: string | null }[] }>;
  events: { t: number; name: string }[];
  meta?: Record<string, unknown>;
}

export interface Mixer {
  clips: Record<string, Clip>;
  has(name: string): boolean;
  play(track: number, clip: string, opts?: { mix?: number; hold?: boolean; weight?: number }): number;
  setWeight(track: number, weight: number): void;
  current(track: number): { clip: string | null; time: number; completed: boolean; token: number } | null;
}

export interface MascotController {
  readonly player: {
    mixer: Mixer;
    addClip(clip: Clip): void;
    /** Damped gaze (pupils, small head/torso turn), -1..1 per axis; null returns to the clip's own. */
    lookAt(dir: { x: number; y: number } | null): void;
  };
  readonly svg: SVGSVGElement;
  readonly state: string;
  send(type: string, extra?: { link?: string }): boolean;
}

export interface AnimatedCharacterProps {
  character: string;
  stateMachine: string;
  initialState?: string;
  onEvent?: (e: MascotEvent) => void;
  reducedMotion?: boolean | 'auto';
  cursorTracking?: boolean;
  quality?: 'high' | 'low';
  locale?: string;
  lazyMargin?: string;
  className?: string;
  style?: CSSProperties;
}

export interface AnimatedCharacterHandle {
  send: (event: string, extra?: { link?: string }) => boolean;
  readonly state: string | null;
  readonly controller: MascotController | null;
}

export const AnimatedCharacter: ForwardRefExoticComponent<AnimatedCharacterProps & RefAttributes<AnimatedCharacterHandle>>;

export const TRACK: { idle: 0; gesture: 1; expression: 2; overlay: 3; talk: 4; blink: 5 };
