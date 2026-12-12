export interface DatedEntryData {
  title: string;
  titleHref?: string;
  logo?: string;
  subtitle?: string;
  subtitleHref?: string;
  date: string;
  location: string;
  bullets?: string[];
  description?: string;
  extra?: { label: string; href: string };
  /** Tech stack tags (e.g. React Native • TypeScript). Used in project layout. */
  tags?: string[];
  /** Role line (e.g. Frontend Engineer). Used in project layout. */
  role?: string;
  /** Demo GIF URL for preview modal. Used in project layout. */
  /** Screen recording (MP4, H.264, muted) shown in the demo dialog. */
  demoVideo?: string;
}

export type ProjectCategory = 'commercial-mobile' | 'commercial-web' | 'personal';

export type ProjectBadge = 'live' | 'demo' | 'appStore';

export type ProjectActionType = 'demo' | 'website' | 'appStore' | 'github';

export interface ProjectActionLink {
  type: ProjectActionType;
  label: string;
  href: string;
}

/**
 * Recolors a single-color logo so it stays visible on the current theme.
 * - 'dark': shown as-is in light mode, turned white in dark mode.
 * - 'light': turned white in light mode, shown as-is in dark mode.
 * Leave unset for full-color logos, which are shown as-is in both themes.
 */
export type LogoInvert = 'dark' | 'light';

export interface ProjectEntry extends DatedEntryData {
  category: ProjectCategory;
  logoInvert?: LogoInvert;
  badges?: ProjectBadge[];
  links?: ProjectActionLink[];
}

export interface LanguageData {
  name: string;
  level: string;
  filledDots: number;
}

export interface SocialLinkData {
  name: string;
  href: string;
  icon: 'linkedin' | 'github';
}

export interface AchievementData {
  title: string;
  description: string;
  icon: 'mobile' | 'realtime' | 'architecture';
}

export type SkillItem = string | { name: string; href: string };

export interface SkillGroup {
  category: string;
  items: SkillItem[];
}

export interface ContactData {
  phone: string;
  email: string;
  linkedinUrl: string;
  location: string;
}

export interface ResumeData {
  name: string;
  tagline: string;
  about?: string;
  contact: ContactData;
  summary: string;
  skills: SkillGroup[];
  experience: DatedEntryData[];
  projects: ProjectEntry[];
  languages: LanguageData[];
  social: SocialLinkData[];
  achievements: AchievementData[];
  /** Intro text before the links, e.g. "For more projects, please visit my " */
  moreProjectsIntro: string;
  /** Links shown after intro, e.g. LinkedIn page, GitHub */
  moreProjectsLinks: { label: string; href: string }[];
}
