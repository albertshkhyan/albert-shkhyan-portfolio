import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, MapPin, X } from 'lucide-react';
import { FIRST_DESTINATION, WORLDS, type World } from './worlds';
import { useLottie } from './lottie';
import './WorldSelect.css';

const IMAGE_URL = `${import.meta.env.BASE_URL}worlds/`;
/** How long the select burst plays before the menu closes. */
const SELECT_MS = 650;

interface WorldSelectProps {
  open: boolean;
  onClose: () => void;
  reduceMotion: boolean;
}

/**
 * "Choose a world": the portfolio links as a game-style level select. Modal dialog, portalled to
 * <body>. Desktop: a row of world cards; tablet: a grid; phones: a full-screen swipe picker.
 */
export default function WorldSelect({ open, onClose, reduceMotion }: WorldSelectProps) {
  return createPortal(
    <AnimatePresence>
      {open && <WorldSelectDialog key="world-select" onClose={onClose} reduceMotion={reduceMotion} />}
    </AnimatePresence>,
    document.body,
  );
}

function WorldSelectDialog({ onClose, reduceMotion }: Omit<WorldSelectProps, 'open'>) {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(FIRST_DESTINATION);
  const [selected, setSelected] = useState<number | null>(null);
  const motionOn = !reduceMotion;

  const centerCard = useCallback(
    (index: number, smooth: boolean) => {
      const track = trackRef.current;
      const card = cardRefs.current[index];
      if (!track || !card || track.scrollWidth <= track.clientWidth + 1) return;
      const t = track.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      track.scrollTo({
        left: track.scrollLeft + (c.left + c.width / 2) - (t.left + t.width / 2),
        behavior: smooth && motionOn ? 'smooth' : 'auto',
      });
    },
    [motionOn],
  );

  // Open: lock page scroll, focus the first destination (centred on phones).
  useEffect(() => {
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    cardRefs.current[FIRST_DESTINATION]?.focus({ preventScroll: true });
    centerCard(FIRST_DESTINATION, false);
    return () => {
      root.style.overflow = prevOverflow;
    };
  }, [centerCard]);

  // Phones: the card nearest the centre of the swipe track is the active one.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (track.scrollWidth <= track.clientWidth + 1) return;
        const t = track.getBoundingClientRect();
        const mid = t.left + t.width / 2;
        let best = 0;
        let bestDist = Infinity;
        cardRefs.current.forEach((card, i) => {
          if (!card) return;
          const r = card.getBoundingClientRect();
          const d = Math.abs(r.left + r.width / 2 - mid);
          if (d < bestDist) {
            bestDist = d;
            best = i;
          }
        });
        setActive(best);
      });
    };
    track.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      track.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const focusCard = (index: number) => {
    const i = (index + WORLDS.length) % WORLDS.length;
    cardRefs.current[i]?.focus({ preventScroll: true });
    centerCard(i, true);
    setActive(i);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Tab') {
      // Focus trap: cycle through the dialog's visible controls.
      const items = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [],
      ).filter((el) => el.getClientRects().length > 0);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }
    const onCard = cardRefs.current.findIndex((c) => c === document.activeElement);
    if (onCard < 0) return;
    const moves: Record<string, number> = {
      ArrowRight: onCard + 1,
      ArrowDown: onCard + 1,
      ArrowLeft: onCard - 1,
      ArrowUp: onCard - 1,
      Home: 0,
      End: WORLDS.length - 1,
    };
    if (e.key in moves) {
      e.preventDefault();
      focusCard(moves[e.key]);
    }
  };

  const select = (index: number, e: MouseEvent<HTMLElement>) => {
    // Cmd/Ctrl/Shift/middle click opens a background tab: the visitor stays, so does the menu.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    if (selected !== null) return;
    setSelected(index);
    window.setTimeout(onClose, motionOn ? SELECT_MS : 0);
  };

  const fade = { duration: motionOn ? 0.28 : 0.15, ease: 'easeOut' } as const;

  return (
    <motion.div
      className="ws-overlay"
      data-world-select
      data-reduced-motion={reduceMotion || undefined}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: fade }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="ws-stars" aria-hidden />
      {motionOn && <Warp />}
      <div
        ref={dialogRef}
        className="ws-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        onKeyDown={handleKeyDown}
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.header
          className="ws-header"
          initial={motionOn ? { opacity: 0, y: -12 } : { opacity: 0 }}
          animate={{ opacity: 1, y: 0, transition: { ...fade, delay: motionOn ? 0.1 : 0 } }}
        >
          <div>
            <p className="ws-kicker">Portfolio worlds</p>
            <h2 id={titleId} className="ws-title">
              Choose a world
            </h2>
            <p id={descId} className="sr-only">
              {WORLDS.length} worlds. Use the arrow keys to move between them and Enter to travel. Escape closes.
            </p>
          </div>
          <button type="button" className="ws-close" onClick={onClose} aria-label="Close world menu">
            <X className="size-5" aria-hidden />
          </button>
        </motion.header>

        <ul ref={trackRef} className="ws-track" aria-label="Worlds">
          {WORLDS.map((world, i) => (
            <motion.li
              key={world.id}
              className={`ws-slot${world.current ? ' ws-slot--current' : ''}`}
              initial={motionOn ? { opacity: 0, y: 32, scale: 0.94 } : { opacity: 0 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: motionOn
                  ? { type: 'spring', stiffness: 260, damping: 24, delay: 0.12 + i * 0.07 }
                  : fade,
              }}
              exit={motionOn ? { opacity: 0, y: 16, transition: { duration: 0.15 } } : { opacity: 0 }}
            >
              <WorldCard
                world={world}
                index={i}
                active={active === i}
                selected={selected === i}
                motionOn={motionOn}
                cardRef={(el) => {
                  cardRefs.current[i] = el;
                }}
                onActivate={() => setActive(i)}
                onSelect={(e) => select(i, e)}
              />
            </motion.li>
          ))}
        </ul>

        <motion.footer
          className="ws-footer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { ...fade, delay: motionOn ? 0.35 : 0 } }}
        >
          <div className="ws-dots" role="group" aria-label="Choose a world to show">
            {WORLDS.map((world, i) => (
              <button
                key={world.id}
                type="button"
                className="ws-dot"
                aria-label={`Show ${world.title}`}
                aria-current={active === i ? 'true' : undefined}
                style={{ '--accent': world.accent } as CSSProperties}
                onClick={() => focusCard(i)}
              />
            ))}
          </div>
          <p className="ws-hint ws-hint--touch" aria-hidden>
            Swipe to explore
          </p>
          <p className="ws-hint ws-hint--keys" aria-hidden>
            <kbd>←</kbd>
            <kbd>→</kbd> move <span className="ws-hint__sep" /> <kbd>Enter</kbd> travel <span className="ws-hint__sep" />{' '}
            <kbd>Esc</kbd> close
          </p>
        </motion.footer>
      </div>
    </motion.div>
  );
}

interface WorldCardProps {
  world: World;
  index: number;
  active: boolean;
  selected: boolean;
  motionOn: boolean;
  cardRef: (el: HTMLElement | null) => void;
  onActivate: () => void;
  onSelect: (e: MouseEvent<HTMLElement>) => void;
}

function WorldCard({ world, index, active, selected, motionOn, cardRef, onActivate, onSelect }: WorldCardProps) {
  const blurbId = useId();
  const Icon = world.icon;
  const style = { '--accent': world.accent } as CSSProperties;
  const common = {
    className: `ws-card${world.current ? ' ws-card--current' : ''}`,
    style,
    'data-active': active || undefined,
    'data-selected': selected || undefined,
    'aria-describedby': blurbId,
    onFocus: onActivate,
    onPointerEnter: (e: PointerEvent) => e.pointerType === 'mouse' && onActivate(),
    onClick: onSelect,
  };

  const inner = (
    <>
      <span className="ws-card__bg" aria-hidden>
        {world.image && <img
            src={`${IMAGE_URL}${world.image}`}
            alt=""
            decoding="async"
            draggable={false}
            onError={(e) => {
              e.currentTarget.hidden = true;
            }}
          />}
      </span>
      <span className="ws-card__shade" aria-hidden />
      <span className="ws-card__frame" aria-hidden />
      <Portal accent={world.accent} active={active} motionOn={motionOn} />
      {selected && motionOn && <Burst accent={world.accent} />}
      <span className="ws-card__body">
        <span className="ws-card__kicker">
          {world.current ? <MapPin className="size-3.5" aria-hidden /> : <Icon className="size-3.5" aria-hidden />}
          {world.kicker}
        </span>
        <span className="ws-card__title">{world.title}</span>
        <span className="ws-card__blurb" id={blurbId}>
          {world.blurb}
          {world.href && <span className="sr-only"> (opens in a new tab)</span>}
        </span>
        <span className="ws-card__cta" aria-hidden>
          {world.cta}
          {world.href && <ArrowUpRight className="size-4" />}
        </span>
      </span>
      <span className="ws-card__index" aria-hidden>
        {String(index).padStart(2, '0')}
      </span>
    </>
  );

  if (world.href) {
    return (
      <a {...common} ref={cardRef} href={world.href} target="_blank" rel="noopener noreferrer" aria-label={world.ariaLabel}>
        {inner}
      </a>
    );
  }
  return (
    <button {...common} ref={cardRef} type="button" aria-label={world.ariaLabel} aria-current="page">
      {inner}
    </button>
  );
}

/** Portal ring: Lottie loop (fast when the card is active); a static CSS ring until it is drawn. */
function Portal({ accent, active, motionOn }: { accent: string; active: boolean; motionOn: boolean }) {
  const { containerRef, ready } = useLottie({
    name: 'portal-ring',
    accent,
    loop: true,
    enabled: motionOn,
    speed: active ? 2.4 : 0.8,
  });
  return (
    <span className="ws-portal" data-ready={ready || undefined} aria-hidden>
      <span className="ws-ring" />
      <span ref={containerRef} className="ws-portal__lottie" />
    </span>
  );
}

function Burst({ accent }: { accent: string }) {
  const { containerRef } = useLottie({ name: 'select-burst', accent });
  return <span ref={containerRef} className="ws-burst" aria-hidden />;
}

/** The open flourish: plays once behind the cards, skipped if it would start late. */
function Warp() {
  const [done, setDone] = useState(false);
  const { containerRef } = useLottie({
    name: 'menu-open',
    preserveAspectRatio: 'xMidYMid slice',
    maxDelayMs: 250,
    onComplete: () => setDone(true),
  });
  if (done) return null;
  return <div ref={containerRef} className="ws-warp" aria-hidden />;
}
