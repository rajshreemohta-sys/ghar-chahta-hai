"use client";

import { PUNE_AREAS, type PuneArea } from "@/config/options";
import type { Person } from "@/config/people";
import { colorClasses } from "@/config/theme";
import { cn } from "@/lib/cn";
import type { Draft, DraftPatch } from "@/lib/preferences/draft";
import { FieldError } from "../FieldError";
import { StepHeading } from "../StepHeading";

interface Props {
  person: Person;
  draft: Draft;
  onChange: (patch: DraftPatch) => void;
  error: string | null;
}

export function AreasStep({ person, draft, onChange, error }: Props) {
  const color = colorClasses[person.color];
  const excluded = new Set(draft.excludedAreas);

  function toggle(area: PuneArea) {
    onChange((d) => {
      const next = new Set(d.excludedAreas);
      if (next.has(area)) next.delete(area);
      else next.add(area);
      return { excludedAreas: PUNE_AREAS.filter((a) => next.has(a)) };
    });
  }

  return (
    <div>
      <StepHeading
        title="Any areas you won't consider?"
        hint="Tap the ones that are a no for you. Leave everything untapped if you're open to anywhere."
      />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Areas you won't consider">
        {PUNE_AREAS.map((area) => {
          const no = excluded.has(area);
          return (
            <button
              key={area}
              type="button"
              onClick={() => toggle(area)}
              aria-pressed={no}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-sm font-bold transition active:scale-95",
                no ? cn(color.solid, "border-transparent") : "border-line bg-white hover:bg-cream-deep",
              )}
            >
              {no && <span aria-hidden>✕</span>}
              <span className={cn(no && "line-through decoration-2")}>{area}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-5 text-sm text-cocoa-soft" aria-live="polite">
        {excluded.size === 0
          ? "You're open to every area on the list."
          : `Not considering ${excluded.size} area${excluded.size === 1 ? "" : "s"}.`}
      </p>
      <FieldError message={error} />
    </div>
  );
}
