"use client";

import type { Person } from "@/config/people";
import { colorClasses } from "@/config/theme";
import { cn } from "@/lib/cn";
import { formatRupees } from "@/lib/format";
import { parseNumber, type Draft, type DraftPatch } from "@/lib/preferences/draft";
import { FieldError } from "../FieldError";
import { StepHeading } from "../StepHeading";

const QUICK_PICKS = [10000, 12000, 15000, 18000, 20000, 25000];

interface Props {
  person: Person;
  draft: Draft;
  onChange: (patch: DraftPatch) => void;
  error: string | null;
}

export function BudgetStep({ person, draft, onChange, error }: Props) {
  const color = colorClasses[person.color];
  const amount = parseNumber(draft.maxRent);

  return (
    <div>
      <StepHeading
        title="What's the most you can put toward rent each month?"
        hint="Just your share, not the whole flat. Be honest; this stays private."
      />
      <label htmlFor="max-rent" className="sr-only">
        Your monthly rent contribution in rupees
      </label>
      <div
        className={cn(
          "flex items-center rounded-2xl border-2 bg-white px-4 transition focus-within:shadow-soft",
          error ? "border-terracotta" : cn("border-line", color.focusBorder),
        )}
      >
        <span className="text-2xl font-bold text-cocoa-soft">₹</span>
        <input
          id="max-rent"
          inputMode="numeric"
          autoComplete="off"
          placeholder="15,000"
          value={draft.maxRent}
          onChange={(e) => onChange({ maxRent: e.target.value })}
          aria-invalid={!!error}
          aria-describedby={error ? "max-rent-error" : undefined}
          className="w-full bg-transparent px-2 py-4 text-2xl font-bold outline-none placeholder:text-cocoa-soft/40"
        />
        <span className="shrink-0 text-cocoa-soft">/ month</span>
      </div>
      {!error && Number.isFinite(amount) && amount > 0 && (
        <p className="mt-2 text-sm text-cocoa-soft">That&apos;s {formatRupees(amount)} a month from you.</p>
      )}
      <FieldError id="max-rent-error" message={error} />

      <p className="mb-2 mt-6 text-sm font-semibold text-cocoa-soft">Or pick a round number</p>
      <div className="flex flex-wrap gap-2">
        {QUICK_PICKS.map((value) => {
          const active = amount === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => onChange({ maxRent: String(value) })}
              aria-pressed={active}
              className={cn(
                "rounded-full border px-4 py-2 text-sm font-bold transition",
                active ? cn(color.solid, "border-transparent") : "border-line bg-white hover:bg-cream-deep",
              )}
            >
              {formatRupees(value)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
