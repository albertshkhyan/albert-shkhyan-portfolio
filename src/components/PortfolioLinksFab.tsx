import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Globe, LayoutGrid, Sparkles } from 'lucide-react';
import type { AnimatedCharacterHandle } from '../vendor/animatic/animatic-runtime.js';
import { initialGuideMode, markGuideMet, markGuideSeen } from './guide/guideControls';

const guideCharacterImage = `${import.meta.env.BASE_URL}images/ui-guide-character-click-here.png`;

// The animated guide (runtime + assets) loads in its own chunk, after first paint.
const GuideCharacter = lazy(() => import('./guide/GuideCharacter'));

/** Guide states before the character is on screen: a click then simply skips him. */
const GUIDE_NOT_SHOWN = new Set(['Hidden', 'BreakingScreen', 'PeekHidden', 'PeekBreak']);

const PORTFOLIO_LINKS = [
  {
    href: 'https://albertshkhyan.github.io/3d-portfolio-solar-system-/',
    label: '3D Solar System',
    icon: Globe,
    ariaLabel: 'Open 3D Solar System portfolio',
  },
  {
    href: 'https://albertshkhyan.github.io/solo-leveling-portfolio/',
    label: 'Anime portfolio',
    icon: Sparkles,
    ariaLabel: 'Open anime portfolio (Solo Leveling)',
  },
] as const;

const MENU_VARIANTS = {
  closed: {
    opacity: 0,
    scale: 0.8,
    y: 8,
    transition: { duration: 0.15 },
  },
  open: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: 0.2,
      staggerChildren: 0.04,
      delayChildren: 0.02,
    },
  },
};

const ITEM_VARIANTS = {
  closed: { opacity: 0, y: 4 },
  open: { opacity: 1, y: 0 },
};

const FAB_GUIDE_DELAY_MS = 1500;

export function PortfolioLinksFab() {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const guideRef = useRef<AnimatedCharacterHandle | null>(null);
  const reduceMotion = useReducedMotion();
  const [guideRevealed, setGuideRevealed] = useState(false);
  const [guideMode] = useState(initialGuideMode);
  // Reduced motion shows the static image, and only on a first visit.
  const [guideActive, setGuideActive] = useState(() => guideMode === 'full' || (guideMode === 'peek' && !reduceMotion));

  const close = useCallback(() => setIsOpen(false), []);

  const sendToGuide = useCallback((event: string) => {
    guideRef.current?.send(event);
  }, []);

  const handleGuideAccept = useCallback(() => setIsOpen(true), []);
  const handleGuideMet = useCallback(() => markGuideMet(), []);
  const handleGuideGone = useCallback(() => {
    markGuideSeen();
    setGuideActive(false);
  }, []);

  const handleFabClick = useCallback(() => {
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
      if (containerRef.current?.contains(e.target as Node)) return;
      close();
    };
    document.addEventListener('keydown', handleEscape);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [close, sendToGuide]);

  return (
    <div
      ref={containerRef}
      className="no-print fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3"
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
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="fab-menu"
            className="flex flex-col items-end gap-2"
            initial="closed"
            animate="open"
            exit="closed"
            variants={MENU_VARIANTS}
          >
            {PORTFOLIO_LINKS.map(({ href, label, icon: Icon, ariaLabel }) => (
              <motion.a
                key={href}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                variants={ITEM_VARIANTS}
                className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-surface text-body shadow-md ring-1 ring-border hover:bg-surface-subtle hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-surface"
                aria-label={ariaLabel}
                title={label}
              >
                <Icon className="size-5 shrink-0" aria-hidden />
                <span className="pr-3 pl-1 text-caption font-medium">{label}</span>
              </motion.a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <motion.button
        ref={fabRef}
        type="button"
        onClick={handleFabClick}
        onPointerEnter={(e) => e.pointerType === 'mouse' && sendToGuide('FAB_HOVER')}
        onPointerLeave={(e) => e.pointerType === 'mouse' && sendToGuide('FAB_LEAVE')}
        onFocus={() => sendToGuide('FAB_HOVER')}
        onBlur={() => sendToGuide('FAB_LEAVE')}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close portfolio links' : 'More portfolios'}
        aria-haspopup="true"
        className="flex min-h-11 min-w-11 items-center justify-center rounded-full bg-primary text-white shadow-md hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-surface disabled:opacity-50 disabled:cursor-not-allowed"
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
