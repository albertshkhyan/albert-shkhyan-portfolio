import { Linkedin } from 'lucide-react';
import { ThemeToggle } from '../ThemeToggle';
import { resumeData } from '../../data/resumeData';
import { DownloadIcon, MailIcon } from '../icons/LiveIcons';
import { IconLocation, IconMail, IconPhone } from './Icons';
import { ProofRun } from './ProofRun';

export type ResumeHeaderProps = {
  resumePdfUrl?: string;
};

/**
 * Opens like a terminal: `whoami` is typed, the name comes back as its output, then the proof
 * strip runs (ProofRun). Staging lives in index.css (.prompt-type, .boot); reduced motion shows
 * everything at once.
 */
export function ResumeHeader({ resumePdfUrl }: ResumeHeaderProps) {
  const { name, tagline, about, contact } = resumeData;

  return (
    <header>
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-6">
        <div className="min-w-0 flex-[1_1_32rem]">
          <p className="font-mono text-caption text-primary" aria-hidden>
            ~/portfolio ${' '}
            <span className="prompt-type">whoami</span>
            <span className="prompt-cursor">▍</span>
          </p>
          <h1
            className="boot mt-3 font-display text-[clamp(2.5rem,7vw,4.5rem)] font-bold leading-none tracking-[-0.03em] text-heading"
            style={{ '--d': '0.55s' } as React.CSSProperties}
          >
            {name}
          </h1>
          <p
            className="boot mt-3 font-display text-[clamp(1.25rem,3vw,1.75rem)] font-medium leading-tight text-accent"
            style={{ '--d': '0.65s' } as React.CSSProperties}
          >
            {tagline}
          </p>
          {about && (
            <p
              className="boot mt-3 max-w-xl text-body-lg text-body"
              style={{ '--d': '0.75s' } as React.CSSProperties}
            >
              {about}
            </p>
          )}
        </div>

        <div className="no-print flex w-full flex-wrap items-center gap-3 lg:w-56 lg:flex-col lg:items-stretch">
          <div className="order-last flex justify-end lg:order-first">
            <ThemeToggle />
          </div>
          <a
            href={`mailto:${contact.email}`}
            className="li-host btn-ink inline-flex min-h-12 w-full items-center sm:w-auto lg:w-full justify-center gap-2 rounded-lg bg-accent-fill px-4 font-mono text-[0.9375rem] font-semibold text-on-accent"
            aria-label="Email Albert"
          >
            <MailIcon size={16} />
            email albert
            <span aria-hidden className="btn-arrow">
              →
            </span>
          </a>
          {resumePdfUrl && (
            <a
              href={resumePdfUrl}
              download="Albert_Shkhyan_Resume.pdf"
              className="li-host inline-flex min-h-12 w-full sm:w-auto lg:w-full items-center justify-center gap-2 rounded-lg border-[1.5px] border-border-strong px-4 font-mono text-[0.9375rem] text-heading transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              aria-label="Download CV (PDF)"
            >
              <DownloadIcon size={16} />
              download cv.pdf
            </a>
          )}
        </div>
      </div>

      <ul
        role="list"
        aria-label="Contact"
        className="mt-6 grid grid-cols-1 gap-x-6 gap-y-2 text-caption text-body sm:flex sm:flex-wrap"
      >
        <li className="li-host flex items-center gap-2">
          <IconPhone />
          <a href={`tel:${contact.phone}`} className="hover:text-primary" aria-label="Phone number">
            {contact.phone}
          </a>
        </li>
        <li className="li-host flex items-center gap-2">
          <IconMail />
          <a href={`mailto:${contact.email}`} className="hover:text-primary" aria-label="Email address">
            {contact.email}
          </a>
        </li>
        <li className="flex items-center gap-2">
          <Linkedin className="shrink-0 text-primary" size={16} aria-hidden />
          <a
            href={contact.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-1 underline-offset-2 hover:text-primary"
            aria-label="LinkedIn profile"
          >
            LinkedIn
          </a>
        </li>
        <li className="li-host flex items-center gap-2">
          <IconLocation />
          {contact.location}
        </li>
      </ul>

      <ProofRun />
    </header>
  );
}
