"use client";

import { FEATURES, WEIGHTS, type FeatureId, type Weight } from "@/config/options";
import type { Person } from "@/config/people";
import { colorClasses } from "@/config/theme";
import { Button, Notice } from "@/components/ui";
import { cn } from "@/lib/cn";
import { countMustHaves, type Draft, type DraftPatch } from "@/lib/preferences/draft";
import { BATHROOMS_MAX, BATHROOMS_MIN, type FeatureChoice } from "@/lib/preferences/schema";
import { FieldError } from "../FieldError";
import { StepHeading } from "../StepHeading";

const LEVELS = [
  { id: "must_have", label: "Must have" },
  { id: "nice_to_have", label: "Nice to have" },
  { id: "dont_care", label: "Don't care" },
] as const;

interface Props {
  person: Person;
  draft: Draft;
  onChange: (patch: DraftPatch) => void;
  error: string | null;
  showMustHaveWarning: boolean;
  onConfirmMustHaves: () => void;
}

export function FlatStep({ person, draft, onChange, error, showMustHaveWarning, onConfirmMustHaves }: Props) {
  const color = colorClasses[person.color];

  function setChoice(id: FeatureId, choice: FeatureChoice | ((current?: FeatureChoice) => FeatureChoice)) {
    onChange((d) => ({
      features: { ...d.features, [id]: typeof choice === "function" ? choice(d.features[id]) : choice },
    }));
  }

  function pickLevel(id: FeatureId, level: (typeof LEVELS)[number]["id"]) {
    if (level === "nice_to_have") {
      // Keep her previous weight if she had one; otherwise start in the middle.
      setChoice(id, (current) => ({ level, weight: current?.level === "nice_to_have" ? current.weight : "medium" }));
    } else {
      setChoice(id, { level });
    }
  }

  const bathrooms = draft.minBathrooms;

  return (
    <div>
      <StepHeading title="The flat itself" hint="What does the ghar need to have for you?" />

      <section className="rounded-2xl border border-line bg-white p-4">
        <h3 className="font-bold">Minimum bathrooms</h3>
        <div className="mt-3 flex items-center gap-4">
          <button
            type="button"
            aria-label="Fewer bathrooms"
            disabled={bathrooms <= BATHROOMS_MIN}
            onClick={() => onChange({ minBathrooms: bathrooms - 1 })}
            className="size-11 rounded-full border border-line text-xl font-bold hover:bg-cream-deep disabled:opacity-40"
          >
            −
          </button>
          <span className="min-w-24 text-center text-lg font-bold" aria-live="polite">
            {bathrooms} bathroom{bathrooms === 1 ? "" : "s"}
          </span>
          <button
            type="button"
            aria-label="More bathrooms"
            disabled={bathrooms >= BATHROOMS_MAX}
            onClick={() => onChange({ minBathrooms: bathrooms + 1 })}
            className="size-11 rounded-full border border-line text-xl font-bold hover:bg-cream-deep disabled:opacity-40"
          >
            +
          </button>
        </div>
      </section>

      <h3 className="mb-3 mt-8 font-bold">For each of these, how much does it matter?</h3>
      <ul className="flex flex-col gap-3">
        {FEATURES.map((feature) => {
          const choice = draft.features[feature.id];
          return (
            <li key={feature.id} className="rounded-2xl border border-line bg-white p-4">
              <p className="font-bold" id={`feature-${feature.id}`}>
                <span aria-hidden className="mr-2">
                  {feature.emoji}
                </span>
                {feature.label}
              </p>
              <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-full bg-cream-deep p-1" role="radiogroup" aria-labelledby={`feature-${feature.id}`}>
                {LEVELS.map((level) => {
                  const active = choice?.level === level.id;
                  return (
                    <button
                      key={level.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => pickLevel(feature.id, level.id)}
                      className={cn(
                        "rounded-full px-1 py-2 text-[0.8rem] font-bold transition sm:text-sm",
                        active ? cn(color.solid, "shadow-soft") : "text-cocoa-soft hover:text-cocoa",
                      )}
                    >
                      {level.label}
                    </button>
                  );
                })}
              </div>
              {choice?.level === "nice_to_have" && (
                <div className="mt-3">
                  <p className="text-sm font-semibold text-cocoa-soft" id={`weight-${feature.id}`}>
                    How much would you like it?
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-labelledby={`weight-${feature.id}`}>
                    {WEIGHTS.map((w) => {
                      const active = choice.weight === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setChoice(feature.id, { level: "nice_to_have", weight: w.id as Weight })}
                          className={cn(
                            "rounded-full border px-3 py-1.5 text-sm font-bold transition",
                            active ? cn(color.soft, color.border, color.text) : "border-line hover:bg-cream-deep",
                          )}
                        >
                          {w.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <FieldError message={error} />

      {showMustHaveWarning && (
        <Notice tone="warning" className="mt-5">
          <p className="font-bold">That&apos;s a lot of dealbreakers ({countMustHaves(draft)}). Fewer ghars will qualify. Sure?</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" color={person.color} className="px-4 py-2 text-sm" onClick={onConfirmMustHaves}>
              Yes, I&apos;m sure
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="px-4 py-2 text-sm"
              onClick={() => document.getElementById("feature-lift")?.scrollIntoView({ behavior: "smooth", block: "center" })}
            >
              Let me rethink
            </Button>
          </div>
        </Notice>
      )}
    </div>
  );
}
