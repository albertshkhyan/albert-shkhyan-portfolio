import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { AnimatePresence, motion, type Variants } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { WORLDS, type World } from './worlds';
import { SolarArt, WarriorArt } from './WorldArt';
import './FloatingWorlds.css';

const ART: Record<World['id'], () => React.JSX.Element> = {
  solar: SolarArt,
  anime: WarriorArt,
};

/** How long the "chosen" pop plays before the cards fold back into the button. */
const CHOOSE_CLOSE_MS = 520;

interface Props {
  open: boolean;
  id: string;
  reduceMotion: boolean;
  /** `tab`: the visitor tabbed out of the cards (focus is moving on, don't pull it back). */
  onClose: (reason?: 'tab') => void;
  /** Card under the pointer / keyboard focus (null when none), for the guide to react to. */
  onCardFocus?: (world: World | null, el: HTMLElement | null) => void;
  onChoose?: (world: World) => void;
}

/**
 * Two small illustrated cards that grow out of the floating button and fold back into it.
 * A disclosure, not a dialog: the page stays visible and usable around it.
 */
export function FloatingWorlds({ open, id, reduceMotion, onClose, onCardFocus, onChoose }: Props) {
  const listRef = useRef<HTMLUListElement>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const hovered = useRef<string | null>(null);
  const count = WORLDS.length;

  // Focus the first card when the menu opens (menu-button pattern).
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => listRef.current?.querySelector<HTMLElement>('a')?.focus({ preventScroll: true }), 30);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!chosen) return;
    const t = setTimeout(
      () => {
        setChosen(null);
        onClose();
      },
      reduceMotion ? 0 : CHOOSE_CLOSE_MS,
    );
    return () => clearTimeout(t);
  }, [chosen, onClose, reduceMotion]);

  const handleKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const links = Array.from(listRef.current?.querySelectorAll<HTMLElement>('a') ?? []);
    const i = links.indexOf(document.activeElement as HTMLElement);
    let next = -1;
    // Tab past the last card leaves the menu (also when nothing focusable follows it on the page).
    if (e.key === 'Tab' && !e.shiftKey && i === links.length - 1) {
      onClose('tab');
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (i + 1) % links.length;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (i - 1 + links.length) % links.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = links.length - 1;
    if (next < 0) return;
    e.preventDefault();
    links[next]?.focus();
  };

  const handleClick = (world: World) => (e: MouseEvent<HTMLAnchorElement>) => {
    // New-tab / new-window clicks: the visitor stays here, leave the menu as it is.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    setChosen(world.id);
    onChoose?.(world);
  };

  // Index 0 sits nearest the button: it comes out first and goes back last.
  const variants: Variants = reduceMotion
    ? {
        hidden: { opacity: 0 },
        shown: { opacity: 1, transition: { duration: 0.15 } },
        gone: { opacity: 0, transition: { duration: 0.1 } },
      }
    : {
        hidden: (i: number) => ({
          opacity: 0,
          scale: 0.2,
          x: 24,
          y: 40 + i * 70,
          rotate: i % 2 ? -14 : 12,
        }),
        shown: (i: number) => ({
          opacity: 1,
          scale: 1,
          x: 0,
          y: 0,
          rotate: 0,
          transition: {
            type: 'spring',
            stiffness: 420,
            damping: 24,
            mass: 0.8,
            delay: i * 0.07,
          },
        }),
        gone: (i: number) => ({
          opacity: 0,
          scale: 0.2,
          x: 24,
          y: 40 + i * 70,
          rotate: i % 2 ? -10 : 10,
          transition: {
            duration: 0.22,
            ease: [0.5, 0, 0.75, 0],
            delay: (count - 1 - i) * 0.05,
          },
        }),
      };

  return (
    <AnimatePresence>
      {open && (
        <motion.nav key="fw" id={id} className="fw-menu" aria-label="Portfolio worlds" data-world-select>
          <ul ref={listRef} className="fw-list" onKeyDown={handleKeyDown}>
            {WORLDS.map((world, idx) => {
              // Rendered top-down; the bottom card is nearest the button.
              const fromButton = count - 1 - idx;
              const Art = ART[world.id];
              return (
                <motion.li
                  key={world.id}
                  className="fw-item"
                  custom={fromButton}
                  variants={variants}
                  initial="hidden"
                  animate="shown"
                  exit="gone"
                >
                  <a
                    href={world.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={world.ariaLabel}
                    className="fw-card"
                    data-world={world.id}
                    data-chosen={chosen === world.id || undefined}
                    style={{ '--fw-accent': world.accent } as React.CSSProperties}
                    onClick={handleClick(world)}
                    // Real mouse movement only: a card sweeping under a resting cursor as it emerges is not a hover.
                    onPointerMove={(e) => {
                      if (e.pointerType !== 'mouse' || hovered.current === world.id) return;
                      hovered.current = world.id;
                      onCardFocus?.(world, e.currentTarget);
                    }}
                    onPointerLeave={(e) => {
                      if (e.pointerType !== 'mouse' || hovered.current !== world.id) return;
                      hovered.current = null;
                      onCardFocus?.(null, null);
                    }}
                    // Keyboard focus only: the focus the menu gives the first card on a mouse open is not a "look".
                    onFocus={(e) => e.currentTarget.matches(':focus-visible') && onCardFocus?.(world, e.currentTarget)}
                    onBlur={() => onCardFocus?.(null, null)}
                  >
                    {Art && <Art />}
                    <span className="fw-shade" aria-hidden />
                    <span className="fw-text" aria-hidden>
                      <span className="fw-kicker">{world.kicker}</span>
                      <span className="fw-title">{world.title}</span>
                    </span>
                    <span className="fw-go" aria-hidden>
                      <ArrowUpRight className="size-3.5" strokeWidth={2.6} />
                    </span>
                    <span className="fw-pop" aria-hidden />
                  </a>
                </motion.li>
              );
            })}
          </ul>
        </motion.nav>
      )}
    </AnimatePresence>
  );
}
