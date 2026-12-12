import type { AnimatedCharacterHandle, MascotController } from '../../vendor/animatic/animatic-runtime.js';

/**
 * full: first visit (breaks in, points, invites). peek: later visit ("welcome back", then calm mode).
 * resident: another page load in the same tab (straight into calm mode, no greeting).
 */
export type GuideMode = 'full' | 'peek' | 'resident';

/** The introduction (full or peek) has played in this tab: later loads get the resident guide. */
export const GUIDE_SEEN_KEY = 'portfolio:guide-seen';
/** The visitor has seen the full introduction: later visits get the short "welcome back" peek. */
export const GUIDE_MET_KEY = 'portfolio:guide-met';
/** The visitor dismissed him (Esc / the bubble's ×): no guide for the rest of the tab session. */
export const GUIDE_DISMISSED_KEY = 'portfolio:guide-dismissed';

const session = () => sessionStorage;
const local = () => localStorage;

function readFlag(storage: () => Storage, key: string) {
  try {
    return storage().getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeFlag(storage: () => Storage, key: string, on: boolean) {
  try {
    if (on) storage().setItem(key, '1');
    else storage().removeItem(key);
  } catch {
    /* storage unavailable (private mode): the guide may show again, which is harmless */
  }
}

export const markGuideMet = () => writeFlag(local, GUIDE_MET_KEY, true);
export const markGuideSeen = () => writeFlag(session, GUIDE_SEEN_KEY, true);
export const markGuideDismissed = () => writeFlag(session, GUIDE_DISMISSED_KEY, true);

/** Forget that this browser has seen the guide (next load gets the full introduction). */
export function resetGuideFlags() {
  writeFlag(session, GUIDE_SEEN_KEY, false);
  writeFlag(session, GUIDE_DISMISSED_KEY, false);
  writeFlag(local, GUIDE_MET_KEY, false);
}

/**
 * `?guide=` URL switch (any build; handy for checking a deploy too):
 * - full / peek / resident: play that version now, whatever the visitor has seen
 * - off: no guide on this load
 * - reset: forget the saved flags, then behave like a first visit
 */
type GuideOverride = GuideMode | 'off' | 'reset';

function urlOverride(): GuideOverride | null {
  try {
    const v = new URLSearchParams(window.location.search).get('guide');
    return v === 'full' || v === 'peek' || v === 'resident' || v === 'off' || v === 'reset' ? v : null;
  } catch {
    return null;
  }
}

/** Which guide (if any) this page load gets. */
export function initialGuideMode(): GuideMode | null {
  const override = urlOverride();
  if (override === 'off') return null;
  if (override === 'full' || override === 'peek' || override === 'resident') return override;
  if (override === 'reset') resetGuideFlags();
  if (readFlag(session, GUIDE_DISMISSED_KEY)) return null;
  if (readFlag(session, GUIDE_SEEN_KEY)) return 'resident';
  return readFlag(local, GUIDE_MET_KEY) ? 'peek' : 'full';
}

/** Dev-only console / test handle: `window.__guide`. */
export interface GuideDevHandle {
  readonly state: string | null;
  readonly controller: MascotController | null;
  send(event: string, extra?: { link?: string }): boolean;
  /** Clear the saved flags and reload (optionally forcing a mode). */
  reset(mode?: GuideMode): void;
}

declare global {
  interface Window {
    __guide?: GuideDevHandle;
  }
}

export function exposeGuideDevHandle(get: () => AnimatedCharacterHandle | null): () => void {
  if (!import.meta.env.DEV) return () => {};
  window.__guide = {
    get state() {
      return get()?.state ?? null;
    },
    get controller() {
      return get()?.controller ?? null;
    },
    send: (event, extra) => get()?.send(event, extra) ?? false,
    reset(mode) {
      resetGuideFlags();
      const url = new URL(window.location.href);
      if (mode) url.searchParams.set('guide', mode);
      else url.searchParams.delete('guide');
      window.location.assign(url);
    },
  };
  return () => {
    delete window.__guide;
  };
}
