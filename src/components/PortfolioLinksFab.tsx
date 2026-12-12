import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { GridIcon } from './icons/LiveIcons';
import type { AnimatedCharacterHandle } from '../vendor/animatic/animatic-runtime.js';
import { initialGuideMode, markGuideDismissed, markGuideMet, markGuideSeen } from './guide/guideControls';
import type { World } from './worlds/worlds';

const guideStillImage = `${import.meta.env.BASE_URL}animatic/albert-guide/still.webp`;

// The animated guide (runtime + assets) loads in its own chunk, after first paint.
const GuideCharacter = lazy(() => import('./guide/GuideCharacter'));

// The world cards (illustrations + styles) load on first intent to open them.
const loadWorldMenu = () => import('./worlds/FloatingWorlds');
const FloatingWorlds = lazy(() => loadWorldMenu().then((m) => ({ default: m.FloatingWorlds })));

const MENU_ID = 'portfolio-worlds';

/** Guide states before the character is on screen (cards opened then are presented once he arrives). */
const GUIDE_NOT_SHOWN = new Set(['Hidden', 'BreakingScreen', 'PeekHidden', 'PeekBreak', 'ResidentHidden', 'ResidentBreak']);
/** Retries for the "welcome back" line while he finishes something he can't interrupt (e.g. the goodbye). */
const RETURN_RETRY_MS = 700;
const RETURN_RETRIES = 6;

const FAB_GUIDE_DELAY_MS = 1500;

export function PortfolioLinksFab() {
  const [isOpen, setIsOpen] = useState(false);
  const [menuLoaded, setMenuLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const guideRef = useRef<AnimatedCharacterHandle | null>(null);
  /** What the guide looks at while the cards are open: the card under the pointer / focus. */
  const lookRef = useRef<HTMLElement | null>(null);
  const openRef = useRef(false);
  /** A world was chosen: 'chosen' until the page loses focus ('away'), then he greets on return. */
  const awayRef = useRef<'chosen' | 'away' | null>(null);
  const reduceMotion = useReducedMotion();
  const [guideRevealed, setGuideRevealed] = useState(false);
  const [guideMode] = useState(initialGuideMode);
  // He lives here for the whole visit (reduced motion: the static image); only a dismissal removes him.
  const [guideActive, setGuideActive] = useState(() => guideMode !== null);

  /** Set when the cards close because focus is moving on (Tab): no focus return to the button. */
  const keepFocus = useRef(false);
  const close = useCallback((reason?: 'tab') => {
    keepFocus.current = reason === 'tab';
    setIsOpen(false);
  }, []);
  useEffect(() => {
    openRef.current = isOpen;
  }, [isOpen]);

  /** Hover / focus / touch of the button: fetch the menu chunk ahead of the click. */
  const prepareMenu = useCallback(() => {
    loadWorldMenu().catch(() => {});
  }, []);

  const sendToGuide = useCallback((event: string) => guideRef.current?.send(event) ?? false, []);

  /** He invited the visitor in (button, bubble link): open the cards. */
  const handleGuideAccept = useCallback(() => {
    setMenuLoaded(true);
    setIsOpen(true);
  }, []);
  const handleGuideMet = useCallback(() => markGuideMet(), []);
  /** Only an explicit dismissal (Esc, the bubble's ×) gets here: no guide for the rest of the tab. */
  const handleGuideGone = useCallback(() => {
    markGuideDismissed();
    setGuideActive(false);
  }, []);

  const handleFabClick = useCallback(() => {
    setMenuLoaded(true);
    const opening = !openRef.current;
    setIsOpen(opening);
    if (!guideActive || !opening || reduceMotion) return;
    const state = guideRef.current?.state;
    // Still on his way in: GuideCharacter presents the cards once he arrives.
    if (state && !GUIDE_NOT_SHOWN.has(state)) sendToGuide('MENU_OPEN');
  }, [guideActive, reduceMotion, sendToGuide]);

  /** Card under the pointer / keyboard focus: he looks at it and says its line. */
  const handleCardFocus = useCallback(
    (world: World | null, el: HTMLElement | null) => {
      lookRef.current = el;
      sendToGuide(world ? `CARD_${world.id.toUpperCase()}` : 'CARD_LEAVE');
    },
    [sendToGuide],
  );

  /** A world was chosen: he cheers ("See you there!") and settles in to wait for the visitor's return. */
  const handleChoose = useCallback(() => {
    if (!guideActive || reduceMotion) return;
    sendToGuide('WORLD_CHOSEN');
    awayRef.current = 'chosen';
  }, [guideActive, reduceMotion, sendToGuide]);

  // The worlds open in a new tab: when the visitor comes back to this one, he says welcome back.
  useEffect(() => {
    if (!guideActive || reduceMotion) return;
    let timer = 0;
    const left = () => {
      if (awayRef.current === 'chosen') awayRef.current = 'away';
    };
    const back = () => {
      if (awayRef.current !== 'away' || document.visibilityState !== 'visible') return;
      awayRef.current = null;
      let tries = 0;
      const greet = () => {
        if (sendToGuide('RETURNED') || ++tries >= RETURN_RETRIES) return;
        timer = window.setTimeout(greet, RETURN_RETRY_MS);
      };
      greet();
    };
    const onVisibility = () => (document.visibilityState === 'hidden' ? left() : back());
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', left);
    window.addEventListener('focus', back);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', left);
      window.removeEventListener('focus', back);
    };
  }, [guideActive, reduceMotion, sendToGuide]);

  useEffect(() => {
    if (!guideActive) return;
    const t = setTimeout(() => {
      setGuideRevealed(true);
      // The introduction has started in this tab: later loads get the resident guide.
      markGuideSeen();
      if (reduceMotion) handleGuideMet();
    }, FAB_GUIDE_DELAY_MS);
    return () => clearTimeout(t);
  }, [guideActive, reduceMotion, handleGuideMet]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Open cards: Esc folds them back (he stays). Closed: Esc dismisses him for this tab.
      if (openRef.current) close();
      else if (reduceMotion) handleGuideGone();
      else sendToGuide('ON_DISMISS');
    };
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Element;
      if (containerRef.current?.contains(target)) return;
      close();
    };
    document.addEventListener('keydown', handleEscape);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [close, sendToGuide, reduceMotion, handleGuideGone]);

  // The menu chunk itself is small: fetch it once the browser is idle, so the first open is instant.
  useEffect(() => {
    const prefetch = () => loadWorldMenu().catch(() => {});
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(prefetch, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(prefetch, 2500);
    return () => clearTimeout(t);
  }, []);

  // Closing the menu gives focus back to the button (unless the visitor already moved it elsewhere).
  const wasOpen = useRef(false);
  useEffect(() => {
    if (isOpen) {
      wasOpen.current = true;
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    lookRef.current = null;
    sendToGuide('MENU_CLOSE');
    const active = document.activeElement;
    if (keepFocus.current) keepFocus.current = false;
    else if (!active || active === document.body || active.closest('[data-world-select]')) {
      fabRef.current?.focus({ preventScroll: true });
    }
  }, [isOpen, sendToGuide]);

  return (
    <div
      ref={containerRef}
      className="no-print fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3"
      data-guide-root
      role="group"
      aria-label="Other portfolios"
      onBlur={(e) => {
        // Focus moving out of the cards folds them back in.
        const next = e.relatedTarget as Node | null;
        if (openRef.current && next && !containerRef.current?.contains(next)) close();
      }}
    >
      <AnimatePresence>
        {guideActive && guideRevealed && (
          <motion.div
            key="fab-guide"
            layout
            className="guide-dock flex shrink-0 items-end"
            data-menu={isOpen ? 'open' : undefined}
            initial={reduceMotion ? { x: 80, opacity: 0 } : false}
            animate={{ x: 0, opacity: 1 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.35 } }}
            transition={{
              duration: 0.25,
              layout: { type: 'spring', stiffness: 260, damping: 30 },
            }}
          >
            {reduceMotion ? (
              // The still points at the button: hidden while the cards are open. Decorative (the
              // button has its own name), so the bubble is hidden from screen readers too.
              <div
                className={`guide-still transition-opacity ${isOpen ? 'invisible opacity-0' : ''}`}
                aria-hidden
              >
                <span className="guide-still__bubble">Curious? Click here.</span>
                <img
                  src={guideStillImage}
                  alt=""
                  width={184}
                  height={288}
                  className="h-36 w-auto select-none object-contain object-bottom"
                  draggable={false}
                />
              </div>
            ) : (
              <Suspense fallback={null}>
                <GuideCharacter
                  mode={guideMode ?? 'full'}
                  handleRef={guideRef}
                  targetRef={fabRef}
                  lookRef={lookRef}
                  menuOpenRef={openRef}
                  onAccept={handleGuideAccept}
                  onGone={handleGuideGone}
                  onMet={handleGuideMet}
                />
              </Suspense>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="fw-anchor">
        <motion.button
          ref={fabRef}
          type="button"
          onClick={handleFabClick}
          onPointerEnter={(e) => {
            prepareMenu();
            if (e.pointerType === 'mouse') sendToGuide('FAB_HOVER');
          }}
          onPointerDown={prepareMenu}
          onPointerLeave={(e) => e.pointerType === 'mouse' && sendToGuide('FAB_LEAVE')}
          onFocus={() => {
            prepareMenu();
            sendToGuide('FAB_HOVER');
          }}
          onBlur={() => sendToGuide('FAB_LEAVE')}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Close portfolio links' : 'More portfolios'}
          aria-controls={MENU_ID}
          className="li-host flex min-h-11 min-w-11 items-center justify-center rounded-full bg-accent-fill text-on-accent shadow-[0_0_0_1.5px_var(--color-on-accent),2px_3px_0_1.5px_var(--color-on-accent)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-50 disabled:cursor-not-allowed"
          whileTap={{ scale: 0.96 }}
        >
          <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }} aria-hidden>
            <GridIcon size={20} />
          </motion.span>
        </motion.button>
        {menuLoaded && (
          <Suspense fallback={null}>
            <FloatingWorlds
              id={MENU_ID}
              open={isOpen}
              onClose={close}
              onChoose={handleChoose}
            onCardFocus={handleCardFocus}
              reduceMotion={!!reduceMotion}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}
