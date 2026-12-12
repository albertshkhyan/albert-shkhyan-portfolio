import type { DatedEntryData } from '../../types/resume';
import { IconCalendar, IconLocation } from './Icons';

function ExperienceLayout({ entry }: { entry: DatedEntryData }) {
  const {
    title,
    titleHref,
    logo,
    subtitle,
    subtitleHref,
    date,
    location,
    bullets,
    description,
    extra,
  } = entry;

  return (
    <article className="text-body pb-6">
      {logo && (
        <img
          src={logo}
          alt=""
          className={`mb-3 h-12 w-auto object-contain ${title !== 'Mementix' ? 'dark:brightness-0 dark:invert' : ''}`}
        />
      )}
      <h3 className="font-display text-heading-lg font-bold tracking-[-0.01em] text-heading">
        {titleHref ? (
          <a
            href={titleHref}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:text-primary-dark underline"
          >
            {title}
          </a>
        ) : (
          title
        )}
      </h3>
      {subtitle && (
        <p className="mt-1">
          {subtitleHref ? (
            <a
              href={subtitleHref}
              target="_blank"
              rel="noopener noreferrer"
              className="text-body-lg font-semibold text-primary hover:text-primary-dark underline"
            >
              {subtitle}
            </a>
          ) : (
            <span className="text-body-lg font-semibold text-primary">
              {subtitle}
            </span>
          )}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs text-muted">
        <span className="li-host inline-flex items-center gap-1.5">
          <IconCalendar />
          {date}
        </span>
        <span className="li-host inline-flex items-center gap-1.5">
          <IconLocation />
          {location}
        </span>
      </div>
      {bullets && (
        <ul className="log-list mt-3 space-y-1.5 text-body">
          {bullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      )}
      {description && <p className="mt-2 text-body">{description}</p>}
      {extra && (
        <p className="mt-2 text-body">
          <span className="font-medium">{extra.label} </span>
          <a
            href={extra.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:text-primary-dark underline"
          >
            {extra.href}
          </a>
        </p>
      )}
    </article>
  );
}

type DatedEntryProps = {
  entry: DatedEntryData;
};

export function DatedEntry({ entry }: DatedEntryProps) {
  return <ExperienceLayout entry={entry} />;
}
