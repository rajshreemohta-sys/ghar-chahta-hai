import type { Evaluation } from "@/lib/matching/evaluate";
import { eliminatedHeadline, failureText, uncheckedText } from "@/lib/matching/describe";
import { cn } from "@/lib/cn";

/**
 * A flat's result: ruled out (with every reason, never a score) or its
 * one combined score. Reused by the review cards later.
 */
export function ListingVerdict({ evaluation, className }: { evaluation: Evaluation; className?: string }) {
  if (evaluation.status === "eliminated") {
    const [, ...rest] = evaluation.failures;
    return (
      <div className={cn("rounded-2xl border border-terracotta/25 bg-terracotta-soft/70 p-4", className)}>
        <p className="text-xs font-bold uppercase tracking-wider text-terracotta-deep">Ruled out</p>
        <p className="mt-1 font-bold leading-snug">{eliminatedHeadline(evaluation.failures)}</p>
        {rest.length > 0 && (
          <>
            <p className="mt-3 text-sm font-semibold text-cocoa-soft">Also:</p>
            <ul className="mt-1 list-disc pl-5 text-sm leading-relaxed text-cocoa-soft">
              {rest.map((f, i) => (
                <li key={i}>{failureText(f)}</li>
              ))}
            </ul>
          </>
        )}
        <Unchecked items={evaluation.unchecked} />
      </div>
    );
  }

  const { score } = evaluation;
  return (
    <div className={cn("flex items-center gap-4 rounded-2xl border border-sage/30 bg-sage-soft/70 p-4", className)}>
      {score !== null && (
        <div
          className="flex size-16 shrink-0 flex-col items-center justify-center rounded-full bg-white shadow-soft"
          aria-label={`${score}% combined score`}
        >
          <span className="font-display text-xl font-semibold leading-none">{score}%</span>
        </div>
      )}
      <div className="min-w-0">
        <p className="font-bold text-sage-deep">✓ Meets everyone&apos;s must-haves</p>
        <p className="mt-0.5 text-sm leading-snug text-cocoa-soft">
          {score === null
            ? "Nobody listed any nice-to-haves, so there's nothing to score."
            : `Has ${score}% of all three of your nice-to-haves, weighted by how much each one matters.`}
        </p>
        <Unchecked items={evaluation.unchecked} />
      </div>
    </div>
  );
}

function Unchecked({ items }: { items: Evaluation["unchecked"] }) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-2 text-xs leading-relaxed text-cocoa-soft">
      {items.map((u, i) => (
        <li key={i}>⚠️ {uncheckedText(u)}</li>
      ))}
    </ul>
  );
}
