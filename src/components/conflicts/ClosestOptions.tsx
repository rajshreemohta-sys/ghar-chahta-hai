import { PersonChip } from "@/components/ui";
import type { AreaOption } from "@/lib/conflicts/analyze";
import { placeName } from "@/lib/conflicts/describe";
import { cn } from "@/lib/cn";

/** Areas that come closest, with who would stretch and by how much. Never a recommendation. */
export function ClosestOptions({ options }: { options: AreaOption[] }) {
  if (options.length === 0) return null;
  return (
    <section aria-labelledby="closest-options">
      <h2 id="closest-options" className="font-display text-2xl font-semibold">
        Areas that come closest
      </h2>
      <p className="mt-1 text-cocoa-soft">
        Not a recommendation, just options to talk through. Each one asks someone to stretch a little.
      </p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {options.map((option) => (
          <li key={option.area} className="rounded-card border border-line bg-white p-4 shadow-soft">
            <p className="font-display text-lg font-semibold">{option.area}</p>
            <ul className="mt-3 flex flex-col gap-3">
              {option.fits.map((fit) => (
                <li key={`${fit.anchor.person}-${fit.anchor.label}`} className="text-sm leading-snug">
                  <PersonChip id={fit.anchor.person} />
                  <p className="mt-1 text-cocoa-soft">
                    ~{fit.minutes} min to {placeName(fit.anchor)}
                  </p>
                  <p className={cn("font-bold", fit.over ? "text-terracotta-deep" : "text-sage-deep")}>
                    {fit.over ? `${fit.over} min more than her ${fit.anchor.maxMinutes}` : `✓ within her ${fit.anchor.maxMinutes}`}
                  </p>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
