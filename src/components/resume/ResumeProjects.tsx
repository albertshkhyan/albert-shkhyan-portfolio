import { useMemo, useState } from 'react';
import { resumeData } from '../../data/resumeData';
import type { ProjectCategory } from '../../types/resume';
import { DemoModal } from './DemoModal';
import { ProjectCard } from './ProjectCard';
import { ProjectFilterToggle } from './ProjectFilterToggle';
import { filterProjectsByCategory, type ProjectFilter } from './projectFilter';
import { SectionHeader } from './SectionHeader';

const CATEGORY_SECTIONS: { key: ProjectCategory; title: string; intro?: string }[] = [
  {
    key: 'commercial-mobile',
    title: 'Selected Mobile Projects',
    intro: 'Some work is proprietary, so I describe the product without sharing private code.',
  },
  { key: 'commercial-web', title: 'Selected Web Projects' },
  { key: 'personal', title: 'Personal Projects' },
];

/**
 * Projects across the full width of the page, below the two resume columns: two cards per row
 * from `lg`, one on smaller screens. Dotted rules separate the rows (none above the first row).
 */
export function ResumeProjects() {
  const { projects, moreProjectsIntro, moreProjectsLinks } = resumeData;
  const [demo, setDemo] = useState<{ title: string; videoSrc: string } | null>(null);
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>('all');

  const predicate = useMemo(() => filterProjectsByCategory(projectFilter), [projectFilter]);
  const groupedProjects = useMemo(() => {
    const byCategory: Record<ProjectCategory, typeof projects> = {
      'commercial-mobile': [],
      'commercial-web': [],
      personal: [],
    };
    projects.forEach((p) => {
      if (predicate(p.category)) byCategory[p.category].push(p);
    });
    return CATEGORY_SECTIONS.filter((s) => byCategory[s.key].length > 0).map((s) => ({
      ...s,
      entries: byCategory[s.key],
    }));
  }, [projects, predicate]);

  return (
    <section className="pb-6">
      <SectionHeader
        title="Projects"
        rightContent={<ProjectFilterToggle value={projectFilter} onChange={setProjectFilter} />}
      />
      {groupedProjects.map((group) => (
        <div key={group.key} className="mt-10 first:mt-0">
          <h3 className="font-display text-heading font-semibold text-heading">{group.title}</h3>
          {group.intro && <p className="mt-1 text-caption text-muted">{group.intro}</p>}
          <ul
            role="list"
            className="mt-2 grid grid-cols-1 gap-x-12 lg:grid-cols-2 [&>li]:border-t [&>li]:border-dashed [&>li]:border-divider [&>li]:py-5 [&>li:first-child]:border-t-0 lg:[&>li:nth-child(2)]:border-t-0"
          >
            {group.entries.map((entry, i) => (
              <li key={`${entry.title}-${i}`}>
                <ProjectCard
                  entry={entry}
                  onOpenDemo={
                    entry.demoVideo ? (title, videoSrc) => setDemo({ title, videoSrc }) : undefined
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="mt-6 text-body text-muted">
        {moreProjectsIntro}
        {moreProjectsLinks.map((link, i) => (
          <span key={link.href}>
            {i > 0 && ' or '}
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:text-primary-dark underline"
            >
              {link.label}
            </a>
          </span>
        ))}
        .
      </p>

      {demo && (
        <DemoModal open title={demo.title} videoSrc={demo.videoSrc} onClose={() => setDemo(null)} />
      )}
    </section>
  );
}
