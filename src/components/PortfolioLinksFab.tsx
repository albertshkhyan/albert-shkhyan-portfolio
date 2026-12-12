import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { LayoutGrid } from 'lucide-react';
import type { AnimatedCharacterHandle } from '../vendor/animatic/animatic-runtime.js';
import { initialGuideMode, markGuideMet, markGuideSeen } from './guide/guideControls';
import { preloadWorldMotion } from './worlds/lottie';

const guideCharacterImage = `${import.meta.env.BASE_URL}images/ui-guide-character-click-here.png`;

// The animated guide (runtime + assets) loads in its own chunk, after first paint.
const GuideCharacter = lazy(() => import('./guide/GuideCharacter'));

// The world menu (and its Lottie files) loads on first intent to open it.
const loadWorldSelect = () => import('./worlds/WorldSelect');
const WorldSelect = lazy(loadWorldSelect);

/** Guide states before the character is on screen: a click then simply skips him. */
const GUIDE_NOT_SHOWN = new Set(['Hidden', 'BreakingScreen', 'PeekHidden', 'PeekBreak']);

const FAB_GUIDE_DELAY_MS = 1500;

export function PortfolioLinksFab() {
  const [isOpen, setIsOpen] = useState(false);
  const [menuLoaded, setMenuLoaded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const guideRef = useRef<AnimatedCharacterHandle | null>(null);
  const reduceMotion = useReducedMotion();
  const [guideRevealed, setGuideRevealed] = useState(false);
  const [guideMode] = useState(initialGuideMode);
  // Reduced motion shows the static image, and only on a first visit.
  const [guideActive, setGuideActive] = useState(() => guideMode === 'full' || (guideMode === 'peek' && !reduceMotion));

  const close = useCallback(() => setIsOpen(false), []);

  /** Hover / focus / touch of the button: fetch the menu chunk (and its motion) ahead of the click. */
  const prepareMenu = useCallback(() => {
    loadWorldSelect().catch(() => {});
    if (!reduceMotion) preloadWorldMotion();
  }, [reduceMotion]);

  const sendToGuide = useCallback((event: string) => {
    guideRef.current?.send(event);
  }, []);

  const handleGuideAccept = useCallback(() => {
    setMenuLoaded(true);
    setIsOpen(true);
  }, []);
  const handleGuideMet = useCallback(() => markGuideMet(), []);
  const handleGuideGone = useCallback(() => {
    markGuideSeen();
    setGuideActive(false);
  }, []);

  const handleFabClick = useCallback(() => {
    setMenuLoaded(true);
    setIsOpen((prev) => !prev);
    if (!guideActive) return;
    const state = guideRef.current?.state;
    if (!state || GUIDE_NOT_SHOWN.has(state) || reduceMotion) {
      // Not on screen yet (or static image): no celebration, just retire the guide.
      handleGuideGone();
    } else {
      sendToGuide('FAB_CLICK');
    }
  }, [guideActive, reduceMotion, sendToGuide, handleGuideGone]);

  useEffect(() => {
    if (!guideActive) return;
    if (reduceMotion) handleGuideMet();
    const t = setTimeout(() => setGuideRevealed(true), FAB_GUIDE_DELAY_MS);
    return () => clearTimeout(t);
  }, [guideActive, reduceMotion, handleGuideMet]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      close();
      sendToGuide('ON_DISMISS');
    };
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Element;
      // The world menu (portalled to <body>) closes itself from its backdrop and close button.
      if (containerRef.current?.contains(target) || target.closest?.('[data-world-select]')) return;
      close();
    };
    document.addEventListener('keydown', handleEscape);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [close, sendToGuide]);

  // The menu chunk itself is small: fetch it once the browser is idle, so the first open is instant.
  useEffect(() => {
    const prefetch = () => loadWorldSelect().catch(() => {});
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
    const active = document.activeElement;
    if (!active || active === document.body || active.closest('[data-world-select]')) {
      fabRef.current?.focus({ preventScroll: true });
    }
  }, [isOpen]);

  return (
    <div
      ref={containerRef}
      className={`no-print fixed bottom-6 right-6 flex flex-col items-end gap-3 ${isOpen ? 'z-40 lg:z-[60]' : 'z-40'}`}
      data-guide-root
      role="group"
      aria-label="Other portfolios"
    >
      <AnimatePresence>
        {guideActive && guideRevealed && (
          <motion.div
            key="fab-guide"
            layout
            className="guide-dock flex shrink-0 items-end"
            initial={reduceMotion ? { x: 80, opacity: 0 } : false}
            animate={{ x: 0, opacity: 1 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.35 } }}
            transition={{ duration: 0.25, layout: { type: 'spring', stiffness: 260, damping: 30 } }}
          >
            {reduceMotion ? (
              <img
                src={guideCharacterImage}
                alt=""
                aria-hidden
                className="h-36 w-auto select-none object-contain object-bottom"
                draggable={false}
              />
            ) : (
              <Suspense fallback={null}>
                <GuideCharacter
                  mode={guideMode ?? 'full'}
                  handleRef={guideRef}
                  targetRef={fabRef}
                  onAccept={handleGuideAccept}
                  onGone={handleGuideGone}
                  onMet={handleGuideMet}
                />
              </Suspense>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      {menuLoaded && (
        <Suspense fallback={null}>
          <WorldSelect open={isOpen} onClose={close} reduceMotion={!!reduceMotion} />
        </Suspense>
      )}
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
        aria-haspopup="dialog"
        className="flex min-h-11 min-w-11 items-center justify-center rounded-full bg-primary text-white shadow-md hover:bg-primary-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-50 disabled:cursor-not-allowed"
        whileTap={{ scale: 0.96 }}
      >
        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          aria-hidden
        >
          <LayoutGrid className="size-5" />
        </motion.span>
      </motion.button>
    </div>
  );
}
