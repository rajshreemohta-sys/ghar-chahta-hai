"use client";

import { areaInText } from "@/config/geo";
import { PUNE_AREAS, type PuneArea } from "@/config/options";
import type { Person } from "@/config/people";
import { colorClasses } from "@/config/theme";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { Draft, DraftPatch } from "@/lib/preferences/draft";
import { COMMUTE_MAX, COMMUTE_MIN, MAX_ANCHORS } from "@/lib/preferences/schema";
import { FieldError } from "../FieldError";
import { StepHeading } from "../StepHeading";

interface Props {
  person: Person;
  draft: Draft;
  onChange: (patch: DraftPatch) => void;
  errors: (string | null)[];
}

export function AnchorsStep({ person, draft, onChange, errors }: Props) {
  const color = colorClasses[person.color];
  const anchors = draft.anchors;

  function edit(index: number, patch: Partial<Draft["anchors"][number]>) {
    onChange((d) => ({ anchors: d.anchors.map((a, i) => (i === index ? { ...a, ...patch } : a)) }));
  }

  return (
    <div>
      <StepHeading
        title="Places you need to be near"
        hint="Work, college, family, the gym… Add up to three, with the longest commute you're okay with."
      />

      {anchors.length === 0 && (
        <p className="mb-4 rounded-2xl border border-dashed border-line bg-white/60 px-4 py-5 text-center text-cocoa-soft">
          No places yet. That&apos;s fine if location doesn&apos;t matter much to you.
        </p>
      )}

      <ul className="flex flex-col gap-4">
        {anchors.map((anchor, i) => (
          <li key={i} className={cn("rounded-2xl border-2 bg-white p-4", errors[i] ? "border-terracotta" : "border-line")}>
            <div className="mb-3 flex items-center justify-between">
              <span className={cn("text-sm font-bold uppercase tracking-wider", color.text)}>Place {i + 1}</span>
              <button
                type="button"
                onClick={() => onChange((d) => ({ anchors: d.anchors.filter((_, j) => j !== i) }))}
                className="rounded-full px-3 py-1 text-sm font-semibold text-cocoa-soft hover:bg-cream-deep hover:text-cocoa"
              >
                Remove
              </button>
            </div>
            <label className="block text-sm font-semibold text-cocoa-soft" htmlFor={`anchor-label-${i}`}>
              What and where?
            </label>
            <input
              id={`anchor-label-${i}`}
              value={anchor.label}
              onChange={(e) => {
                const label = e.target.value;
                // If she hasn't picked an area yet, pick it up from the name ("Office in Hinjewadi").
                edit(i, anchor.area ? { label } : { label, area: areaInText(label) });
              }}
              placeholder="Office in Hinjewadi"
              className="mt-1 w-full rounded-xl border border-line bg-cream/50 px-3 py-3 outline-none focus:border-cocoa-soft"
            />
            <label className="mt-3 block text-sm font-semibold text-cocoa-soft" htmlFor={`anchor-area-${i}`}>
              Which area is it in?
            </label>
            <select
              id={`anchor-area-${i}`}
              value={anchor.area ?? ""}
              onChange={(e) => edit(i, { area: (e.target.value || null) as PuneArea | null })}
              className="mt-1 w-full rounded-xl border border-line bg-cream/50 px-3 py-3 outline-none focus:border-cocoa-soft"
            >
              <option value="">Somewhere else / not sure</option>
              {PUNE_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
            <label className="mt-3 block text-sm font-semibold text-cocoa-soft" htmlFor={`anchor-min-${i}`}>
              Longest commute you&apos;re okay with
            </label>
            <div className="mt-1 flex items-center gap-2">
              <input
                id={`anchor-min-${i}`}
                inputMode="numeric"
                value={anchor.maxMinutes}
                onChange={(e) => edit(i, { maxMinutes: e.target.value })}
                placeholder="30"
                className="w-24 rounded-xl border border-line bg-cream/50 px-3 py-3 text-center font-bold outline-none focus:border-cocoa-soft"
              />
              <span className="text-cocoa-soft">minutes</span>
            </div>
            <FieldError message={errors[i]} />
          </li>
        ))}
      </ul>

      {anchors.length < MAX_ANCHORS && (
        <Button
          type="button"
          variant="secondary"
          className="mt-4"
          onClick={() => onChange((d) => ({ anchors: [...d.anchors, { label: "", maxMinutes: "", area: null }] }))}
        >
          + Add a place
        </Button>
      )}
      <p className="mt-4 text-sm text-cocoa-soft">
        Commute time can be {COMMUTE_MIN} to {COMMUTE_MAX} minutes.
      </p>
    </div>
  );
}
