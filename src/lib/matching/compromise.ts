import { FEATURE_IDS, type FeatureId, type Weight } from "@/config/options";
import { people, type PersonId } from "@/config/people";
import type { Listing } from "@/lib/listings/schema";
import { equalShare, hasFeature, WEIGHT_POINTS, type Evaluation, type GroupPreferences } from "./evaluate";

/**
 * For a flat that passes the gate: what's working for each person, and who
 * is compromising on what. Plain data only, so it can be sent to any card
 * without sending anyone's preferences along with it.
 */

/** A commute within this many minutes of her limit counts as a stretch. */
export const COMMUTE_STRETCH_MINUTES = 5;
/** Her share at or above this fraction of her max counts as a stretch. */
export const BUDGET_STRETCH_RATIO = 0.95;

export type Working =
  | { kind: "must_haves"; features: FeatureId[] }
  | { kind: "commute"; anchorLabel: string; minutes: number; maxMinutes: number }
  | { kind: "budget"; share: number; maxRent: number }
  | { kind: "nice_to_have"; feature: FeatureId; weight: Weight };

export type Compromise =
  | { kind: "missing_nice_to_have"; feature: FeatureId; weight: Weight }
  | { kind: "commute_stretch"; anchorLabel: string; minutes: number; maxMinutes: number }
  | { kind: "budget_stretch"; share: number; maxRent: number };

export interface PersonBreakdown {
  person: PersonId;
  working: Working[];
  compromises: Compromise[];
  /** Her own nice-to-haves: points met / possible (0 / 0 when she has none). */
  pointsMet: number;
  pointsPossible: number;
  /** Missed nice-to-have points + 1 per stretch. Higher = giving up more. */
  compromiseWeight: number;
}

export type Headline =
  | { kind: "nobody" }
  | { kind: "only"; person: PersonId }
  | { kind: "most"; person: PersonId }
  | { kind: "some"; people: PersonId[] }
  | { kind: "everyone" };

export interface Breakdown {
  headline: Headline;
  people: PersonBreakdown[];
}

const ORDER = people.map((p) => p.id);

/** Only for flats that pass the gate; ruled-out flats show their reasons instead. */
export function compromiseBreakdown(
  listing: Listing,
  group: GroupPreferences,
  evaluation: Extract<Evaluation, { status: "passes" }>,
): Breakdown {
  const share = equalShare(listing.rent);

  const breakdowns = ORDER.map((person): PersonBreakdown => {
    const prefs = group[person];
    const working: Working[] = [];
    const compromises: Compromise[] = [];

    const musts = FEATURE_IDS.filter((f) => prefs.features[f]?.level === "must_have");
    if (musts.length) working.push({ kind: "must_haves", features: musts });

    for (const anchor of prefs.anchors) {
      const entry = listing.commutes.find((c) => c.person === person && c.anchorLabel === anchor.label);
      if (!entry) continue; // flagged as "not checked" by the verdict
      const item = { anchorLabel: anchor.label, minutes: entry.minutes, maxMinutes: anchor.maxMinutes };
      if (anchor.maxMinutes - entry.minutes < COMMUTE_STRETCH_MINUTES) compromises.push({ kind: "commute_stretch", ...item });
      else working.push({ kind: "commute", ...item });
    }

    if (share >= prefs.maxRent * BUDGET_STRETCH_RATIO) compromises.push({ kind: "budget_stretch", share, maxRent: prefs.maxRent });
    else working.push({ kind: "budget", share, maxRent: prefs.maxRent });

    let pointsMet = 0;
    let pointsPossible = 0;
    let missedPoints = 0;
    // Most important first, so the lines read in order of what matters to her.
    const nice = evaluation.niceToHaves
      .filter((n) => n.person === person)
      .sort((a, b) => b.points - a.points || FEATURE_IDS.indexOf(a.feature) - FEATURE_IDS.indexOf(b.feature));
    for (const n of nice) {
      pointsPossible += n.points;
      if (hasFeature(listing, n.feature)) {
        pointsMet += n.points;
        working.push({ kind: "nice_to_have", feature: n.feature, weight: n.weight });
      } else {
        missedPoints += WEIGHT_POINTS[n.weight];
        compromises.push({ kind: "missing_nice_to_have", feature: n.feature, weight: n.weight });
      }
    }

    const stretches = compromises.filter((c) => c.kind !== "missing_nice_to_have").length;
    return { person, working, compromises, pointsMet, pointsPossible, compromiseWeight: missedPoints + stretches };
  });

  return { headline: headlineFor(breakdowns), people: breakdowns };
}

function headlineFor(breakdowns: PersonBreakdown[]): Headline {
  const top = Math.max(...breakdowns.map((b) => b.compromiseWeight));
  if (top === 0) return { kind: "nobody" };
  const giving = breakdowns.filter((b) => b.compromiseWeight > 0);
  if (giving.length === 1) return { kind: "only", person: giving[0].person };
  const most = breakdowns.filter((b) => b.compromiseWeight === top);
  if (most.length === 1) return { kind: "most", person: most[0].person };
  if (giving.length === breakdowns.length) return { kind: "everyone" };
  return { kind: "some", people: giving.map((b) => b.person) };
}
