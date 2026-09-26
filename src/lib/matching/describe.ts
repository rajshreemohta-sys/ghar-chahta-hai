import { featureLabel, featureMissingText, weightLabel, type Weight } from "@/config/options";
import { listNames, nameOf } from "@/lib/conflicts/describe";
import { formatRupees } from "@/lib/format";
import { floorLabel } from "@/lib/listings/schema";
import type { Compromise, Headline, PersonBreakdown, Working } from "./compromise";
import type { Failure, Unchecked } from "./evaluate";

/** One ruled-out reason in plain language, e.g. "5th floor, no lift, fails Meera". */
export function failureText(f: Failure): string {
  const who = nameOf(f.person);
  switch (f.kind) {
    case "missing_feature":
      return f.feature === "lift"
        ? `${floorLabel(f.floor)}, no lift, fails ${who}`
        : `${featureMissingText(f.feature)}, fails ${who}`;
    case "over_budget":
      return `${formatRupees(f.share)} each, over ${who}'s ${formatRupees(f.maxRent)}`;
    case "excluded_area":
      return `In ${f.area}, which ${who} ruled out`;
    case "commute_too_long":
      return `${f.minutes} min to ${f.anchorLabel}, fails ${who} (max ${f.maxMinutes})`;
    case "too_few_bathrooms":
      return `${f.bathrooms} bathroom${f.bathrooms === 1 ? "" : "s"}, fails ${who} (needs ${f.needed})`;
  }
}

/** The headline for a ruled-out flat, e.g. "Eliminated: 5th floor, no lift, fails Meera". */
export function eliminatedHeadline(failures: Failure[]): string {
  return `Eliminated: ${failureText(failures[0])}`;
}

export function uncheckedText(u: Unchecked): string {
  return `No travel time yet for ${nameOf(u.person)}'s “${u.anchorLabel}”, so that wasn't checked.`;
}

// ── Compromise breakdown ────────────────────────────────────────────────

const howMuch = (w: Weight) => weightLabel(w).toLowerCase(); // "a little" / "quite a bit" / "a lot"

/** "Lift" → "lift", but "AC" stays "AC". */
const inSentence = (label: string) => (label === label.toUpperCase() ? label : label.toLowerCase());

export function workingText(w: Working): string {
  switch (w.kind) {
    case "must_haves":
      return `Has her must-have${w.features.length === 1 ? "" : "s"}: ${w.features.map((f) => inSentence(featureLabel(f))).join(", ")}`;
    case "commute":
      return `${w.minutes} min to ${w.anchorLabel} (her limit is ${w.maxMinutes})`;
    case "budget":
      return `${formatRupees(w.share)} each, within her ${formatRupees(w.maxRent)}`;
    case "nice_to_have":
      return `${featureLabel(w.feature)}, which she'd like ${howMuch(w.weight)}`;
  }
}

export function compromiseText(c: Compromise): string {
  switch (c.kind) {
    case "missing_nice_to_have":
      return `${featureMissingText(c.feature)}, which she'd like ${howMuch(c.weight)}`;
    case "commute_stretch":
      return c.minutes === c.maxMinutes
        ? `${c.minutes} min to ${c.anchorLabel}, right at her limit`
        : `${c.minutes} min to ${c.anchorLabel}, close to her ${c.maxMinutes}-minute limit`;
    case "budget_stretch":
      return c.share === c.maxRent
        ? `${formatRupees(c.share)} each, right at her limit`
        : `${formatRupees(c.share)} each, close to her ${formatRupees(c.maxRent)} limit`;
  }
}

export function headlineText(h: Headline): string {
  switch (h.kind) {
    case "nobody":
      return "Nobody's compromising on this one. 🎉";
    case "only":
      return `Only ${nameOf(h.person)} is compromising here.`;
    case "most":
      return `${nameOf(h.person)} is compromising the most here.`;
    case "some":
      return `${listNames(h.people)} are both giving a little.`;
    case "everyone":
      return "Everyone's giving a little.";
  }
}

/** "Gets 2 of her 3 nice-to-haves" (by count, which reads more naturally than points). */
export function niceToHaveSummary(p: PersonBreakdown): string | null {
  const got = p.working.filter((w) => w.kind === "nice_to_have").length;
  const missed = p.compromises.filter((c) => c.kind === "missing_nice_to_have").length;
  const total = got + missed;
  if (total === 0) return null;
  if (got === total) return total === 1 ? "Gets her nice-to-have" : `Gets all ${total} of her nice-to-haves`;
  return `Gets ${got} of her ${total} nice-to-haves`;
}
