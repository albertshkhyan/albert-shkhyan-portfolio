type SectionHeaderProps = {
  title: string;
  rightContent?: React.ReactNode;
};

/** Section title with a prompt mark and a dashed rule, in the build-log style. */
export function SectionHeader({ title, rightContent }: SectionHeaderProps) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      {/* The ">" mark is CSS (.prompt-title) so the heading text stays just the title: the guide's
          useSectionContext and the e2e tests read it. */}
      <h2 className="prompt-title font-display text-[1.375rem] font-bold leading-tight tracking-[-0.01em] text-heading">
        {title}
      </h2>
      {rightContent}
      <div className="basis-full border-t-[1.5px] border-dashed border-border-strong" aria-hidden />
    </header>
  );
}
