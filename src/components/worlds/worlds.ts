export interface World {
  id: 'solar' | 'anime';
  title: string;
  /** Small label above the title. */
  kicker: string;
  /** Focus ring, glow and chosen-pop colour. */
  accent: string;
  href: string;
  /** Screen-reader name of the card: the labels of the original menu (tests rely on them). */
  ariaLabel: string;
}

/** Top to bottom: the last one sits nearest the button. */
export const WORLDS: readonly World[] = [
  {
    id: 'solar',
    title: 'Solar System',
    kicker: '3D world',
    accent: '#38bdf8',
    href: 'https://albertshkhyan.github.io/3d-portfolio-solar-system-/',
    ariaLabel: 'Open 3D Solar System portfolio',
  },
  {
    id: 'anime',
    title: 'Anime Portfolio',
    kicker: 'Anime world',
    accent: '#a78bfa',
    href: 'https://albertshkhyan.github.io/solo-leveling-portfolio/',
    ariaLabel: 'Open anime portfolio (Solo Leveling)',
  },
];
