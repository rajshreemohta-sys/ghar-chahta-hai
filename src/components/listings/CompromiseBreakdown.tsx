import { PersonChip } from "@/components/ui";
import type { Breakdown } from "@/lib/matching/compromise";
import { compromiseText, headlineText, niceToHaveSummary, workingText } from "@/lib/matching/describe";
import { cn } from "@/lib/cn";

/**
 * Under the score: what's working for each person and who's compromising on
 * what. Descriptive only; it never says which flat to pick.
 */
export function CompromiseBreakdown({ breakdown, className }: { breakdown: Breakdown; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-line bg-cream/60 p-4", className)} aria-label="Compromise breakdown">
      <p className="font-bold">{headlineText(breakdown.headline)}</p>
      <p className="mt-0.5 text-xs text-cocoa-soft">
        <span className="font-bold text-sage-deep">✓</span> working ·{" "}
        <span className="font-bold text-mustard-deep">↔</span> compromising
      </p>

      <ul className="mt-3 flex flex-col divide-y divide-line">
        {breakdown.people.map((p) => {
          const summary = niceToHaveSummary(p);
          return (
            <li key={p.person} className="py-3 first:pt-0 last:pb-0">
              <p className="flex flex-wrap items-center gap-2">
                <PersonChip id={p.person} />
                {summary && <span className="text-sm text-cocoa-soft">{summary}</span>}
              </p>
              <ul className="mt-2 flex flex-col gap-1 text-sm leading-snug">
                {p.working.map((w, i) => (
                  <li key={`w${i}`} className="flex gap-2">
                    <span aria-hidden className="w-4 shrink-0 text-center font-bold text-sage-deep">
                      ✓
                    </span>
                    <span>
                      <span className="sr-only">Working: </span>
                      {workingText(w)}
                    </span>
                  </li>
                ))}
                {p.compromises.map((c, i) => (
                  <li key={`c${i}`} className="flex gap-2">
                    <span aria-hidden className="w-4 shrink-0 text-center font-bold text-mustard-deep">
                      ↔
                    </span>
                    <span>
                      <span className="sr-only">Compromising: </span>
                      {compromiseText(c)}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
