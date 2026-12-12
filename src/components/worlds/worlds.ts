import { FileText, Globe, Sparkles, type LucideIcon } from 'lucide-react';

export interface World {
  id: string;
  title: string;
  /** Small label above the title ("World 01", "You are here"). */
  kicker: string;
  blurb: string;
  /** Glow, frame and portal colour (the portal Lottie is recoloured to it). */
  accent: string;
  icon: LucideIcon;
  /** Card artwork in public/worlds/ (see ASSETS-LICENSES.md); a gradient when missing. */
  image?: string;
  /** External portfolio; the current world has none and simply closes the menu. */
  href?: string;
  /** Screen-reader name of the card. Links keep the labels of the old menu (tests rely on them). */
  ariaLabel: string;
  cta: string;
  current?: boolean;
}

export const WORLDS: readonly World[] = [
  {
    id: 'resume',
    title: 'Résumé',
    kicker: 'You are here',
    blurb: 'Experience, projects and skills.',
    accent: '#5b9cf4',
    icon: FileText,
    image: 'world-resume.webp',
    ariaLabel: 'Résumé, you are here: stay on this page',
    cta: 'Stay here',
    current: true,
  },
  {
    id: 'solar',
    title: '3D Solar System',
    kicker: 'World 01',
    blurb: 'Explore the portfolio as a solar system in 3D.',
    accent: '#38bdf8',
    icon: Globe,
    image: 'world-solar.webp',
    href: 'https://albertshkhyan.github.io/3d-portfolio-solar-system-/',
    ariaLabel: 'Open 3D Solar System portfolio',
    cta: 'Enter world',
  },
  {
    id: 'anime',
    title: 'Anime portfolio',
    kicker: 'World 02',
    blurb: 'The portfolio, reimagined in anime style.',
    accent: '#a78bfa',
    icon: Sparkles,
    image: 'world-anime.webp',
    href: 'https://albertshkhyan.github.io/solo-leveling-portfolio/',
    ariaLabel: 'Open anime portfolio (Solo Leveling)',
    cta: 'Enter world',
  },
];

/** The world that has focus when the menu opens: the first one you can travel to. */
export const FIRST_DESTINATION = WORLDS.findIndex((w) => !w.current);
