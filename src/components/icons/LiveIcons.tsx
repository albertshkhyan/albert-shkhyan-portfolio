import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import './live-icons.css';

/**
 * Living icons: drawn like a pen plotter (stepped strokes) the first time they scroll into view,
 * and each one acts out its meaning when its host is hovered or focused (the phone rings, the
 * envelope opens, the pin hops...). Hover styles key off an ancestor with the class `li-host`.
 *
 * One IntersectionObserver serves every icon. Icons that come into view together are plotted one
 * after another (70 ms apart) so a row of icons reads as being drawn in order.
 * Reduced motion and print show the finished drawing (live-icons.css).
 */

const BATCH_STAGGER_MS = 70;
let sharedObserver: IntersectionObserver | null = null;

function plotter(): IntersectionObserver {
  if (sharedObserver) return sharedObserver;
  sharedObserver = new IntersectionObserver(
    (entries) => {
      let n = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as SVGSVGElement;
        const delay = Number(el.dataset.delay ?? 0) + n * BATCH_STAGGER_MS;
        n += 1;
        el.style.setProperty('--li-d', `${delay}ms`);
        el.setAttribute('data-plotted', '');
        sharedObserver?.unobserve(el);
      }
    },
    { rootMargin: '0px 0px -6% 0px' },
  );
  return sharedObserver;
}

export type LiveIconProps = {
  /** Rendered width and height in px. */
  size?: number;
  className?: string;
  /** Extra wait before plotting (ms), e.g. to start after a headline has landed. */
  delay?: number;
};

type SvgProps = LiveIconProps & { name: string; children: ReactNode };

function Svg({ name, size = 16, className = '', delay = 0, children }: SvgProps) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.dataset.delay = String(delay);
    if (typeof IntersectionObserver === 'undefined') {
      el.setAttribute('data-plotted', '');
      return;
    }
    const io = plotter();
    io.observe(el);
    return () => io.unobserve(el);
  }, [delay]);

  return (
    <svg
      ref={ref}
      className={`li li-${name} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={size <= 18 ? 2 : 1.75}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** A plotted stroke; `i` orders it within the icon. */
function P({ d, i = 0, className = 'p' }: { d: string; i?: number; className?: string }) {
  return <path d={d} pathLength={1} className={className} style={{ '--i': i } as CSSProperties} />;
}

export function PhoneIcon(props: LiveIconProps) {
  return (
    <Svg name="phone" {...props}>
      <g className="body">
        <P d="M5 3.5h3.5l2 5-2.6 1.6a11 11 0 0 0 6 6l1.6-2.6 5 2v3.5a1.5 1.5 0 0 1-1.5 1.5A16.5 16.5 0 0 1 3.5 5 1.5 1.5 0 0 1 5 3.5z" />
      </g>
      <path className="wave" d="M15 3.5a5.5 5.5 0 0 1 5.5 5.5M15 7a2 2 0 0 1 2 2" />
    </Svg>
  );
}

export function MailIcon(props: LiveIconProps) {
  return (
    <Svg name="mail" {...props}>
      <g className="env">
        <P d="M3 5h18v14H3z" />
        <P d="M3 5l9 7 9-7" i={1} />
      </g>
      <path className="trail" d="M-3 9h3M-4.5 12.5h4M-3 16h3" />
    </Svg>
  );
}

export function PinIcon(props: LiveIconProps) {
  return (
    <Svg name="pin" {...props}>
      <g className="pin">
        <P d="M12 20s-6-5.5-6-10.5a6 6 0 0 1 12 0c0 5-6 10.5-6 10.5z" />
        <P d="M12 8a1.5 1.5 0 1 1 0 3 1.5 1.5 0 1 1 0-3z" i={1} />
      </g>
      <P d="M9 22.5h6" i={2} className="p ground" />
    </Svg>
  );
}

export function CalendarIcon(props: LiveIconProps) {
  return (
    <Svg name="cal" {...props}>
      <P d="M4 6h16v14H4z" />
      <P d="M4 10h16M8 3.5v4M16 3.5v4" i={1} />
      <path className="tick" pathLength={1} d="M9 15l2 2 4-4" />
    </Svg>
  );
}

export function ExternalIcon(props: LiveIconProps) {
  return (
    <Svg name="ext" {...props}>
      <P d="M18 14v6H4V6h6" />
      <g className="arr">
        <P d="M14 4h6v6M20 4l-9 9" i={1} />
      </g>
    </Svg>
  );
}

export function PlayIcon(props: LiveIconProps) {
  return (
    <Svg name="play" {...props}>
      <P d="M7 4.5l12 7.5-12 7.5z" className="p tri" />
    </Svg>
  );
}

export function DownloadIcon(props: LiveIconProps) {
  return (
    <Svg name="dl" {...props}>
      <P d="M4 15v5h16v-5" />
      <g className="arr">
        <P d="M12 3v11M7.5 9.5L12 14l4.5-4.5" i={1} />
      </g>
    </Svg>
  );
}

export function AppIcon(props: LiveIconProps) {
  return (
    <Svg name="app" {...props}>
      <P d="M6 3h10v18H6z" />
      <P d="M10 18h2" i={1} />
      <circle className="ring" cx="18" cy="5" r="2.25" />
      <circle className="ping" cx="18" cy="5" r="2.25" style={{ '--i': 2 } as CSSProperties} />
    </Svg>
  );
}

export function RealtimeIcon(props: LiveIconProps) {
  return (
    <Svg name="rt" {...props}>
      <P d="M12 11a1 1 0 1 1 0 2 1 1 0 1 1 0-2z" />
      <g className="a1">
        <P d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7" i={1} />
      </g>
      <g className="a2">
        <P d="M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8" i={2} />
      </g>
    </Svg>
  );
}

export function LayersIcon(props: LiveIconProps) {
  return (
    <Svg name="layers" {...props}>
      <g className="top">
        <P d="M12 3.5l8.5 4.5-8.5 4.5-8.5-4.5z" />
      </g>
      <P d="M3.5 12l8.5 4.5 8.5-4.5" i={1} />
      <g className="bot">
        <P d="M3.5 16l8.5 4.5 8.5-4.5" i={2} />
      </g>
    </Svg>
  );
}

export function SunIcon(props: LiveIconProps) {
  return (
    <Svg name="sun" {...props}>
      <P d="M12 8a4 4 0 1 1 0 8 4 4 0 1 1 0-8z" />
      <g className="rays">
        <P d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" i={1} />
      </g>
    </Svg>
  );
}

export function MoonIcon(props: LiveIconProps) {
  return (
    <Svg name="moon" {...props}>
      <g className="body">
        <P d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z" />
      </g>
      <path className="star" d="M18 2.5v4M16 4.5h4" />
    </Svg>
  );
}

export function MonitorIcon(props: LiveIconProps) {
  return (
    <Svg name="mon" {...props}>
      <P d="M3 4h18v12H3z" />
      <P d="M8 20h8M12 16v4" i={1} />
      <path className="scan" d="M5.5 7h13" />
    </Svg>
  );
}

export function GridIcon(props: LiveIconProps) {
  return (
    <Svg name="grid" {...props}>
      <g className="s s1">
        <P d="M4 4h6v6H4z" />
      </g>
      <g className="s s2">
        <P d="M14 4h6v6h-6z" i={1} />
      </g>
      <g className="s s3">
        <P d="M4 14h6v6H4z" i={2} />
      </g>
      <g className="s s4">
        <P d="M14 14h6v6h-6z" i={3} />
      </g>
    </Svg>
  );
}

export function CloseIcon(props: LiveIconProps) {
  return (
    <Svg name="x" {...props}>
      <g className="x">
        <P d="M6 6l12 12" />
        <P d="M18 6L6 18" i={1} />
      </g>
    </Svg>
  );
}

export function ArrowUpRightIcon(props: LiveIconProps) {
  return (
    <Svg name="aur" {...props}>
      <g className="arr">
        <P d="M7 17L17 7" />
        <P d="M8 7h9v9" i={1} />
      </g>
    </Svg>
  );
}
