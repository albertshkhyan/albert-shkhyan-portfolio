import type { CSSProperties } from 'react';
import { proofChecks, proofCommand, proofResult } from '../../data/proofData';

/** When the first check starts (s): after the name has landed (see .boot in index.css). */
const RUN_START = 0.95;
/** Gap between checks (s). Each bar takes 0.6 s; "✓ pass" lands as its bar fills. */
const RUN_STEP = 0.4;

const delay = (s: number) => ({ '--d': `${s}s` }) as CSSProperties;

/**
 * The signature moment: the resume's four proof points "run" like a test suite, one bar after
 * another, and the run ends green. Plain text for screen readers; bars and ticks are decoration.
 * Reduced motion and print show the finished run.
 */
export function ProofRun() {
  const total = proofChecks.length;
  const resultAt = RUN_START + RUN_STEP * (total - 1) + 0.85;

  return (
    <section
      aria-label="Highlights"
      className="proof-run mt-8 rounded-xl border-[1.5px] border-border bg-surface-subtle px-5 py-4 font-mono text-[0.8125rem] text-heading sm:px-6 sm:py-5 sm:text-[0.9375rem]"
    >
      <p className="text-muted" aria-hidden>
        $ {proofCommand}
      </p>
      <ul role="list" className="mt-3 flex flex-col gap-3">
        {proofChecks.map((label, i) => (
          <li
            key={label}
            className="run grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_auto]"
            style={delay(RUN_START + RUN_STEP * i)}
          >
            <span>{label}</span>
            <span
              className="order-3 col-span-2 h-1.5 overflow-hidden rounded-full bg-border sm:order-2 sm:col-span-1"
              aria-hidden
            >
              <span className="bar block h-full bg-accent" />
            </span>
            <span className="ok order-2 text-accent sm:order-3" aria-hidden>
              ✓ pass
            </span>
          </li>
        ))}
      </ul>
      <p className="run mt-4 text-primary" style={delay(resultAt)}>
        {total} passed · {proofResult}
      </p>
    </section>
  );
}
