import { FEATURE_IDS, type FeatureId, type PuneArea, type Weight } from "@/config/options";
import { people, type PersonId } from "@/config/people";
import type { Listing } from "@/lib/listings/schema";
import type { Preferences } from "@/lib/preferences/schema";

/**
 * Checks one flat against all three friends:
 *  1. The gate: if it breaks even ONE person's hard rule, it's ruled out,
 *     with every reason listed and no score.
 *  2. The score: flats that pass get ONE combined percentage, the weighted
 *     share of everyone's nice-to-haves the flat has (high 3, medium 2, low 1).
 *
 * It never picks a flat. Pure function, no I/O, so it's easy to test.
 */

export const WEIGHT_POINTS: Record<Weight, number> = { low: 1, medium: 2, high: 3 };

export type Failure =
  | { kind: "missing_feature"; person: PersonId; feature: FeatureId; floor: number }
  | { kind: "over_budget"; person: PersonId; share: number; maxRent: number }
  | { kind: "excluded_area"; person: PersonId; area: PuneArea }
  | { kind: "commute_too_long"; person: PersonId; anchorLabel: string; minutes: number; maxMinutes: number }
  | { kind: "too_few_bathrooms"; person: PersonId; bathrooms: number; needed: number };

/** Something we couldn't check (e.g. a place added after the flat was). Never rules a flat out. */
export interface Unchecked {
  kind: "missing_commute";
  person: PersonId;
  anchorLabel: string;
}

/** One nice-to-have, and whether this flat has it. */
export interface NiceToHave {
  person: PersonId;
  feature: FeatureId;
  weight: Weight;
  points: number;
  met: boolean;
}

export type Evaluation =
  | { status: "eliminated"; failures: Failure[]; unchecked: Unchecked[] }
  | {
      status: "passes";
      /** 0–100, or null when nobody has any nice-to-haves to score. */
      score: number | null;
      pointsMet: number;
      pointsPossible: number;
      niceToHaves: NiceToHave[];
      unchecked: Unchecked[];
    };

export type GroupPreferences = Record<PersonId, Preferences>;

const ORDER = people.map((p) => p.id);

/** Rent is split equally between the three of them. */
export function equalShare(rent: number): number {
  return Math.round(rent / ORDER.length);
}

/**
 * Whether the flat satisfies a must-have. A ground-floor flat counts as
 * meeting "lift": the point of the lift is not having to climb stairs.
 */
export function hasFeature(listing: Pick<Listing, "features" | "floor">, feature: FeatureId): boolean {
  if (feature === "lift" && listing.floor === 0) return true;
  return listing.features[feature] === true;
}

export function evaluateListing(listing: Listing, group: GroupPreferences): Evaluation {
  const failures: Failure[] = [];
  const unchecked: Unchecked[] = [];
  const share = equalShare(listing.rent);

  for (const person of ORDER) {
    const prefs = group[person];

    for (const feature of FEATURE_IDS) {
      if (prefs.features[feature]?.level === "must_have" && !hasFeature(listing, feature)) {
        failures.push({ kind: "missing_feature", person, feature, floor: listing.floor });
      }
    }

    if (share > prefs.maxRent) failures.push({ kind: "over_budget", person, share, maxRent: prefs.maxRent });

    if (prefs.excludedAreas.includes(listing.area)) failures.push({ kind: "excluded_area", person, area: listing.area });

    for (const anchor of prefs.anchors) {
      const entry = listing.commutes.find((c) => c.person === person && c.anchorLabel === anchor.label);
      if (!entry) unchecked.push({ kind: "missing_commute", person, anchorLabel: anchor.label });
      else if (entry.minutes > anchor.maxMinutes) {
        failures.push({ kind: "commute_too_long", person, anchorLabel: anchor.label, minutes: entry.minutes, maxMinutes: anchor.maxMinutes });
      }
    }

    if (listing.bathrooms < prefs.minBathrooms) {
      failures.push({ kind: "too_few_bathrooms", person, bathrooms: listing.bathrooms, needed: prefs.minBathrooms });
    }
  }

  if (failures.length > 0) return { status: "eliminated", failures, unchecked };

  const niceToHaves: NiceToHave[] = ORDER.flatMap((person) =>
    FEATURE_IDS.flatMap((feature) => {
      const choice = group[person].features[feature];
      if (choice?.level !== "nice_to_have") return [];
      const points = WEIGHT_POINTS[choice.weight];
      return [{ person, feature, weight: choice.weight, points, met: hasFeature(listing, feature) }];
    }),
  );
  const pointsPossible = niceToHaves.reduce((sum, n) => sum + n.points, 0);
  const pointsMet = niceToHaves.filter((n) => n.met).reduce((sum, n) => sum + n.points, 0);
  const score = pointsPossible === 0 ? null : Math.round((pointsMet / pointsPossible) * 100);

  return { status: "passes", score, pointsMet, pointsPossible, niceToHaves, unchecked };
}
