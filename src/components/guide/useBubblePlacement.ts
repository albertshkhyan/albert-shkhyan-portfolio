import { useEffect, type RefObject } from 'react';

/**
 * Where the speech bubble can sit (styled in index.css via `data-bubble` on the stage):
 * - side: one line, left of his face, tail toward his mouth.
 * - compact: two short lines, same spot, much narrower.
 * - above: one line over his head, tail pointing down.
 */
const PLACEMENTS = ['side', 'compact', 'above'] as const;
type Placement = (typeof PLACEMENTS)[number];

const MARGIN = 6;
const SWAP_FADE_MS = 160;

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const intersect = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/** Line boxes of the page's text and media near `area` (skipping the guide and its button). */
function contentBoxes(area: Box): Box[] {
  const main = document.querySelector('main');
  if (!main) return [];
  const ours = (n: Node) => !!(n instanceof Element ? n : n.parentElement)?.closest('[data-guide-root]');
  const boxes: Box[] = [];
  for (const el of main.querySelectorAll('img, video, canvas, svg, button, input')) {
    if (ours(el)) continue;
    const r = el.getBoundingClientRect();
    if (intersect(r, area) > 0) boxes.push(r);
  }
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeValue?.trim() && !ours(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  const range = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const parent = n.parentElement;
    if (!parent || intersect(parent.getBoundingClientRect(), area) === 0) continue;
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) boxes.push(r);
  }
  return boxes;
}

/** Bubble box without its show/hide transform (offset geometry inside the stage). */
function bubbleBox(bubble: HTMLElement): Box {
  const parent = (bubble.offsetParent as HTMLElement | null) ?? bubble.parentElement!;
  const p = parent.getBoundingClientRect();
  const left = p.left + bubble.offsetLeft - MARGIN;
  const top = p.top + bubble.offsetTop - MARGIN;
  return { left, top, right: left + bubble.offsetWidth + MARGIN * 2, bottom: top + bubble.offsetHeight + MARGIN * 2 };
}

/**
 * Moves the speech bubble to the spot that covers the least page content. Re-checks when a line
 * appears, after scrolling settles and on resize; a change of spot cross-fades.
 */
export function useBubblePlacement(stageRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let current: Placement = 'side';
    let swapTimer = 0;
    let scrollTimer = 0;
    stage.dataset.bubble = current;

    const bestPlacement = (bubble: HTMLElement): Placement => {
      // Measure every candidate synchronously (no paint in between), then restore.
      const boxes = PLACEMENTS.map((p) => {
        stage.dataset.bubble = p;
        return bubbleBox(bubble);
      });
      stage.dataset.bubble = current;
      const area = boxes.reduce((u, b) => ({
        left: Math.min(u.left, b.left),
        top: Math.min(u.top, b.top),
        right: Math.max(u.right, b.right),
        bottom: Math.max(u.bottom, b.bottom),
      }));
      const content = contentBoxes(area);
      const cover = boxes.map((b) => content.reduce((s, c) => s + intersect(b, c), 0));
      // Stay put while the current spot is clear; otherwise the clearest spot (earlier wins ties).
      const cur = PLACEMENTS.indexOf(current);
      if (cover[cur] === 0) return current;
      let best = 0;
      cover.forEach((c, i) => {
        if (c < cover[best]!) best = i;
      });
      return PLACEMENTS[best]!;
    };

    const update = () => {
      const bubble = stage.querySelector<HTMLElement>('.animatic-bubble');
      if (!bubble || bubble.dataset.visible !== 'true' || swapTimer) return;
      const next = bestPlacement(bubble);
      if (next === current) return;
      bubble.dataset.moving = 'true';
      swapTimer = window.setTimeout(() => {
        current = next;
        stage.dataset.bubble = next;
        delete bubble.dataset.moving;
        swapTimer = 0;
      }, SWAP_FADE_MS);
    };

    // A new line: place it before it becomes visible (no cross-fade needed).
    const observer = new MutationObserver(() => {
      const bubble = stage.querySelector<HTMLElement>('.animatic-bubble');
      if (bubble?.dataset.visible !== 'true') return;
      current = bestPlacement(bubble);
      stage.dataset.bubble = current;
    });
    observer.observe(stage, { subtree: true, attributes: true, attributeFilter: ['data-line'] });

    const onScroll = () => {
      clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(update, 140);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      clearTimeout(scrollTimer);
      clearTimeout(swapTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [stageRef]);
}
