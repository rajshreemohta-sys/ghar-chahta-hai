import { featureMissingText } from "@/config/options";
import { nameOf } from "@/lib/conflicts/describe";
import { formatRupees } from "@/lib/format";
import { floorLabel } from "@/lib/listings/schema";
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
