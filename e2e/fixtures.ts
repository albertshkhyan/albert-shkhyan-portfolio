import { test as base, expect, type Page } from '@playwright/test';

/** Loose view of the dev handle (`window.__guide`) and the runtime internals the tests read. */
interface DevMixer {
  tracks: ({ weight: number; clip: { name: string } | null } | undefined)[];
  stop(track: number, mix?: number): void;
  seek(track: number, time: number): void;
  setWeight(track: number, weight: number): void;
  pose(): unknown;
}
interface DevController {
  state: string;
  pause(): void;
  svg: SVGSVGElement;
  player: {
    mixer: DevMixer;
    look: { tx: number; ty: number; enabled: boolean };
    renderer: { apply(pose: unknown): void };
    renderClipFrame(clip: string, time: number, base?: string): void;
  };
}
declare global {
  interface Window {
    __guide?: { state: string | null; controller: DevController | null; send(e: string): boolean };
  }
}

export const SEEN_KEY = 'portfolio:guide-seen';
export const MET_KEY = 'portfolio:guide-met';

/** Fails the test on uncaught page errors and console errors. */
export const test = base.extend<{ pageErrors: string[] }>({
  pageErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(`console: ${m.text()}`);
      });
      await use(errors);
      expect(errors, 'page errors').toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export const guideState = (page: Page) => page.evaluate(() => window.__guide?.state ?? null);

export async function waitForState(page: Page, states: string | string[], timeout = 15_000) {
  const list = Array.isArray(states) ? states : [states];
  await page.waitForFunction((s) => s.includes(window.__guide?.state ?? ''), list, { timeout });
}

export const bubble = (page: Page) => page.locator('.guide-stage .animatic-bubble[data-visible="true"]');
export const stage = (page: Page) => page.locator('.guide-stage');
export const fab = (page: Page) => page.getByRole('button', { name: /More portfolios|Close portfolio links/ });

/** Previous visit: the visitor has already met the guide (next load is the short peek). */
export async function markMet(page: Page) {
  await page.addInitScript((key) => localStorage.setItem(key, '1'), MET_KEY);
}

export const storageFlags = (page: Page) =>
  page.evaluate(([s, m]) => ({ seen: sessionStorage.getItem(s!), met: localStorage.getItem(m!) }), [SEEN_KEY, MET_KEY]);

/**
 * Freezes the character in a deterministic pose for screenshots: stops the render loop, blinks
 * and lean, rewinds the looping idle to t=0 and renders the mixer pose without the procedural
 * layer (gaze, hair spring, randomness).
 */
export async function freezePose(page: Page) {
  await page.evaluate(() => {
    const c = window.__guide!.controller!;
    c.pause();
    const m = c.player.mixer;
    m.stop(5, 0); // blink
    m.setWeight(6, 0); // lean-in
    m.seek(0, 0); // idle loop
    m.seek(3, 0); // aim overlay (constant)
    c.player.renderer.apply(m.pose());
  });
}

/** Renders one clip frame on top of Idle (t=0), paused. */
export async function freezeClipFrame(page: Page, clip: string, time: number) {
  await page.evaluate(
    ([name, t]) => {
      const c = window.__guide!.controller!;
      c.pause();
      c.player.renderClipFrame(name as string, t as number, 'Idle');
    },
    [clip, time] as const,
  );
}

/** Text boxes in <main> that the visible bubble overlaps (outside the guide's own container). */
export function bubbleTextOverlap(page: Page) {
  return page.evaluate(() => {
    const b = document.querySelector('.guide-stage .animatic-bubble[data-visible="true"]');
    if (!b) return null;
    const r = b.getBoundingClientRect();
    const hits: string[] = [];
    const walker = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.nodeValue?.trim() || n.parentElement?.closest('[data-guide-root]')) continue;
      range.selectNodeContents(n);
      for (const t of range.getClientRects()) {
        if (t.right > r.left && t.left < r.right && t.bottom > r.top && t.top < r.bottom) hits.push(n.nodeValue.trim().slice(0, 30));
      }
    }
    return hits;
  });
}
