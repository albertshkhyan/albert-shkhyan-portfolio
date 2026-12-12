import type { LanguageData } from '../../types/resume';

const TOTAL_DOTS = 5;

type ProficiencyIndicatorProps = {
  language: LanguageData;
};

export function ProficiencyIndicator({ language }: ProficiencyIndicatorProps) {
  const { name, level, filledDots } = language;
  return (
    <div className="text-body">
      <p className="font-display font-semibold text-heading">{name}</p>
      <p className="font-mono text-xs text-muted">{level}</p>
      <div className="mt-2 flex gap-[3px]" role="img" aria-label={`${filledDots} of ${TOTAL_DOTS}`}>
        {Array.from({ length: TOTAL_DOTS }, (_, i) => (
          <span
            key={i}
            className={`h-2.5 w-3.5 rounded-[2px] ${
              i < filledDots ? 'bg-accent' : 'border border-border-strong'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
