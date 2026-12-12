import type { LogoInvert, ProjectBadge, ProjectEntry } from '../../types/resume';
import { IconExternalLink, IconPlay } from './Icons';

const LOGO_BOX_SIZE = 48;

const LOGO_INVERT_CLASSES: Record<LogoInvert, string> = {
  dark: 'dark:brightness-0 dark:invert',
  // A white logo: drawn black on the light page, as is on the dark one.
  light: 'brightness-0 dark:brightness-100',
};

const BADGE_LABELS: Record<ProjectBadge, string> = {
  live: 'LIVE',
  demo: 'DEMO',
  appStore: 'APP STORE',
};

type ProjectCardProps = {
  entry: ProjectEntry;
  onOpenDemo?: (title: string, videoUrl: string) => void;
};

export function ProjectCard({ entry, onOpenDemo }: ProjectCardProps) {
  const {
    title,
    titleHref,
    logo,
    logoInvert,
    date,
    location,
    tags,
    role,
    description,
    bullets,
    demoVideo,
    badges,
    links,
  } = entry;

  const actionLinks = links ?? [];
  const hasDemoButton = demoVideo && onOpenDemo;
  const hasLegacyExtra = !links?.length && entry.extra;

  return (
    <article className="text-body pb-8">
      <div className="flex gap-4">
        {logo && (
          <div
            className="flex shrink-0 items-center justify-center overflow-hidden rounded-lg border-[1.5px] border-border bg-surface-subtle p-1"
            style={{ width: LOGO_BOX_SIZE, height: LOGO_BOX_SIZE }}
            aria-hidden
          >
            <img
              src={logo}
              alt=""
              className={`max-h-full max-w-full object-contain ${
                logoInvert ? LOGO_INVERT_CLASSES[logoInvert] : ''
              }`}
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="font-display text-heading-lg font-bold tracking-[-0.01em] text-heading">
              {titleHref ? (
                <a
                  href={titleHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="li-host inline-flex items-center gap-1.5 text-heading no-underline hover:text-primary"
                >
                  {title}
                  <IconExternalLink />
                </a>
              ) : (
                title
              )}
            </h3>
            <span className="font-mono text-xs text-muted">
              {date} {location !== '—' ? `• ${location}` : ''}
            </span>
          </div>

          {badges && badges.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {badges.map((b) => (
                <span
                  key={b}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[0.6875rem] font-medium uppercase tracking-wider text-muted"
                >
                  {b === 'live' && (
                    <span className="live-dot size-1.5 rounded-full bg-accent" aria-hidden />
                  )}
                  {BADGE_LABELS[b]}
                </span>
              ))}
            </div>
          )}

          {tags && tags.length > 0 && (
            <p className="mt-2 font-mono text-xs text-muted">
              {tags.join(' • ')}
            </p>
          )}
          {role && (
            <p className="mt-1 text-caption text-muted">Role: {role}</p>
          )}

          <div className="mt-4 max-w-[65ch]">
            {description && (
              <p className="text-body leading-relaxed">{description}</p>
            )}
            {bullets && bullets.length > 0 && (
              <ul className="log-list mt-2 space-y-1.5 text-body leading-relaxed">
                {bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {hasDemoButton && (
              <button
                type="button"
                onClick={() => onOpenDemo(title, demoVideo)}
                className="li-host inline-flex min-h-9 items-center gap-1.5 rounded-md border-[1.5px] border-accent bg-surface px-3 py-1.5 font-mono text-xs font-semibold text-accent no-underline transition-colors hover:bg-accent-fill hover:text-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <IconPlay />
                play demo
              </button>
            )}
            {actionLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="li-host inline-flex min-h-9 items-center gap-1.5 rounded-md border-[1.5px] border-border bg-surface px-3 py-1.5 font-mono text-xs font-medium text-primary no-underline transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <IconExternalLink />
                {link.label}
              </a>
            ))}
            {hasLegacyExtra && (
              <a
                href={entry.extra!.href}
                target="_blank"
                rel="noopener noreferrer"
                className="li-host inline-flex min-h-9 items-center gap-1.5 rounded-md border-[1.5px] border-border bg-surface px-3 py-1.5 font-mono text-xs font-medium text-primary no-underline transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <IconExternalLink />
                {entry.extra!.label}
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
