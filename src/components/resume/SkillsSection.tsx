import type { SkillItem } from '../../types/resume';
import { resumeData } from '../../data/resumeData';
import { SectionHeader } from './SectionHeader';

const skillLabel = (item: SkillItem): string =>
  typeof item === 'string' ? item : item.name;

export function SkillsSection() {
  return (
    <section className="pb-6">
      <SectionHeader title="Skills" />
      <div className="flex flex-col gap-4">
        {resumeData.skills.map((group, i) => (
          <div key={i} role="group" aria-labelledby={`skills-category-${i}`}>
            <h4
              id={`skills-category-${i}`}
              className="mb-2 font-mono text-xs uppercase tracking-wider text-muted"
            >
              {group.category}
            </h4>
            <ul className="flex flex-wrap gap-x-2 gap-y-2" role="list">
              {group.items.map((item, j) => {
                const name = skillLabel(item);
                const href = typeof item === 'string' ? undefined : item.href;
                // Plain chips; only real links get the link colour and underline.
                const className =
                  'inline-block rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[0.8125rem] text-heading transition-colors hover:border-accent';
                return (
                  <li key={j}>
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${className} text-primary hover:text-primary-dark underline`}
                        aria-label={`${name} (external link)`}
                      >
                        {name}
                      </a>
                    ) : (
                      <span className={className}>{name}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
