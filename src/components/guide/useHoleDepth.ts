import { useEffect, type RefObject } from 'react';

const SVG_NS = 'http://www.w3.org/2000/svg';
let uid = 0;

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

/**
 * Gives the runtime's flat screen-break hole some depth: a soft inner shadow (heavier under the
 * top lip, as if lit from above) and a faint cool glow along the far bottom rim. The layers go
 * inside the hole's own group, so they fade in with it and stay behind the character.
 */
function decorate(group: SVGGElement) {
  const defs = group.querySelector(':scope > defs');
  const hole = group.querySelector<SVGGElement>(':scope > g');
  const base = hole?.querySelector('path');
  const d = base?.getAttribute('d');
  if (!defs || !hole || !base || !d) return;
  group.dataset.depth = 'true';

  const id = `guide-hole-${++uid}`;
  const clip = svgEl('clipPath', { id: `${id}-clip` });
  clip.append(svgEl('path', { d }));
  const blur = svgEl('filter', { id: `${id}-blur`, x: '-20%', y: '-20%', width: '140%', height: '140%' });
  blur.append(svgEl('feGaussianBlur', { stdDeviation: 9 }));
  const rim = svgEl('linearGradient', { id: `${id}-rim`, x1: 0, y1: 0, x2: 0, y2: 1 });
  rim.append(
    svgEl('stop', { offset: '0.45', 'stop-color': '#8fb0ff', 'stop-opacity': 0 }),
    svgEl('stop', { offset: '1', 'stop-color': '#8fb0ff', 'stop-opacity': 0.5 }),
  );
  defs.append(clip, blur, rim);

  const depth = svgEl('g', { 'clip-path': `url(#${id}-clip)`, class: 'guide-hole-depth' });
  depth.append(
    // Even inner shadow around the edge.
    svgEl('path', { d, fill: 'none', stroke: '#000', 'stroke-opacity': 0.55, 'stroke-width': 30, filter: `url(#${id}-blur)` }),
    // Deeper shadow cast by the top lip.
    svgEl('path', {
      d,
      fill: 'none',
      stroke: '#000',
      'stroke-opacity': 0.6,
      'stroke-width': 46,
      filter: `url(#${id}-blur)`,
      transform: 'translate(0 22)',
    }),
    // Light catching the far (bottom) inner rim.
    svgEl('path', { d, fill: 'none', stroke: `url(#${id}-rim)`, 'stroke-width': 7, transform: 'translate(0 -3)' }),
  );
  base.after(depth);
}

/** Watches the stage for the screen-break effect and adds depth to its hole (each time it is built). */
export function useHoleDepth(stageRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const scan = () => {
      for (const g of stage.querySelectorAll<SVGGElement>('g.animatic-screen-break:not([data-depth])')) decorate(g);
    };
    scan();
    const observer = new MutationObserver(scan);
    observer.observe(stage, { subtree: true, childList: true });
    return () => observer.disconnect();
  }, [stageRef]);
}
