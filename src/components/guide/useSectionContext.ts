import { useEffect } from 'react';

export type GuideContext = 'experience' | 'projects' | 'skills' | 'end';

/** Resume section headings → the guide's line for them (Summary keeps the default line). */
const SECTION_CONTEXT: [RegExp, GuideContext][] = [
  [/professional experience/i, 'experience'],
  [/^projects/i, 'projects'],
  [/^skills/i, 'skills'],
  [/key achievements|languages|find me online/i, 'end'],
];

/** The visitor must stay on a section this long before he comments on it. */
const DWELL_MS = 1000;
/** And he talks at most this often. */
const MIN_GAP_MS = 6000;
/** No comments until the visitor has actually scrolled. */
const MIN_SCROLL_Y = 200;

interface Tracked {
  el: Element;
  ctx: GuideContext;
}

function findSections(): Tracked[] {
  return [...document.querySelectorAll('main section')].flatMap((el) => {
    const heading = el.querySelector('h2, h3')?.textContent?.trim() ?? '';
    const ctx = SECTION_CONTEXT.find(([re]) => re.test(heading))?.[1];
    return ctx ? [{ el, ctx }] : [];
  });
}

/** The section the visitor is reading: the one crossing the middle band of the viewport. */
function currentContext(sections: Tracked[]): GuideContext | null {
  if (window.scrollY < MIN_SCROLL_Y) return null;
  const doc = document.documentElement;
  if (window.scrollY + window.innerHeight >= doc.scrollHeight - 80) return 'end';
  const bandTop = window.innerHeight * 0.3;
  const bandBottom = window.innerHeight * 0.6;
  const hits = sections
    .map((s) => ({ ...s, rect: s.el.getBoundingClientRect() }))
    .filter(({ rect }) => rect.top < bandBottom && rect.bottom > bandTop);
  if (!hits.length) return null;
  // Two-column desktop layout: the main (left) column wins; within a column, the section that
  // entered the band most recently.
  const mid = window.innerWidth * 0.45;
  hits.sort((a, b) => Number(a.rect.left >= mid) - Number(b.rect.left >= mid) || b.rect.top - a.rect.top);
  return hits[0]!.ctx;
}

/**
 * Calls `say` when the visitor settles on a resume section. Each line is used once per visit;
 * `say` returns false when the guide is busy (the line is then retried later).
 */
export function useSectionContext(enabled: boolean, say: (ctx: GuideContext) => boolean) {
  useEffect(() => {
    if (!enabled) return;
    const sections = findSections();
    const said = new Set<GuideContext>();
    let candidate: GuideContext | null = null;
    let since = 0;
    let lastSaid = 0;

    const check = () => {
      const now = performance.now();
      const ctx = currentContext(sections);
      if (ctx !== candidate) {
        candidate = ctx;
        since = now;
        return;
      }
      if (!ctx || said.has(ctx) || now - since < DWELL_MS || now - lastSaid < MIN_GAP_MS) return;
      if (say(ctx)) {
        said.add(ctx);
        lastSaid = now;
      }
    };

    const timer = window.setInterval(check, 400);
    return () => window.clearInterval(timer);
  }, [enabled, say]);
}
