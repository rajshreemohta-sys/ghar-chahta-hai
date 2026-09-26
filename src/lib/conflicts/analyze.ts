import { areaInText, travelMinutes } from "@/config/geo";
import { FEATURE_IDS, PUNE_AREAS, type FeatureId, type PuneArea } from "@/config/options";
import { people, type PersonId } from "@/config/people";
import type { Preferences } from "@/lib/preferences/schema";

/**
 * The conflict check: given all three friends' preferences, find the
 * constraints that can't all be true at once — before anyone looks at a
 * single flat. Pure function, no I/O, so it's easy to test.
 *
 * It never decides anything for them. When something clashes, it lists the
 * closest options and how much each person would have to stretch.
 */

export interface AnchorRef {
  person: PersonId;
  label: string;
  /** null when we don't know where this place is (can't check its commute). */
  area: PuneArea | null;
  maxMinutes: number;
}

export interface CommuteFit {
  anchor: AnchorRef;
  minutes: number;
  /** Minutes beyond her limit (0 = within limit). */
  over: number;
}

export interface AreaOption {
  area: PuneArea;
  fits: CommuteFit[];
  totalOver: number;
}

export type Conflict =
  /** Between them, every area on the list has been ruled out. */
  | { kind: "all_areas_excluded" }
  /** No area is within reach of both places, whatever anyone excludes. */
  | { kind: "commutes_too_far_apart"; a: AnchorRef; b: AnchorRef; minutesApart: number }
  /** Every area close enough to this place has been ruled out by someone. */
  | { kind: "nearby_areas_ruled_out"; anchor: AnchorRef; nearby: { area: PuneArea; excludedBy: PersonId[] }[] }
  /** By our estimates, nowhere is this close to the place (limit is tighter than any trip). */
  | { kind: "commute_too_tight"; anchor: AnchorRef; quickest: number }
  /** Each pair works, but no single area works for everyone at once. */
  | { kind: "no_area_fits_everyone" };

export type HeadsUp =
  | { kind: "anchor_without_area"; anchor: AnchorRef }
  | { kind: "few_areas"; areas: PuneArea[] }
  | { kind: "budget_spread"; lowest: { person: PersonId; amount: number }; equalSplitMax: number; combined: number }
  | { kind: "many_must_haves"; count: number };

export interface GroupNeeds {
  mustHaves: { feature: FeatureId; people: PersonId[] }[];
  minBathrooms: { count: number; people: PersonId[] };
  combinedBudget: number;
  excludedAreas: { area: PuneArea; people: PersonId[] }[];
}

export interface ConflictReport {
  conflicts: Conflict[];
  /** When commutes clash: the areas that come closest, best first. */
  closestOptions: AreaOption[];
  headsUps: HeadsUp[];
  /** Areas that pass everyone's exclusions and every commute we can check. */
  workableAreas: PuneArea[];
  groupNeeds: GroupNeeds;
}

export type GroupPreferences = Record<PersonId, Preferences>;

/** Budget gap (₹) at which an equal split noticeably limits the flat's rent. */
export const BUDGET_SPREAD_THRESHOLD = 3000;
/** This many dealbreakers in total gets a gentle heads-up. */
export const MANY_MUST_HAVES = 5;
/** How many "closest options" to show. */
const MAX_OPTIONS = 3;

const ORDER = people.map((p) => p.id);

export function analyzeConflicts(group: GroupPreferences): ConflictReport {
  const excludedBy = new Map<PuneArea, PersonId[]>();
  for (const person of ORDER) {
    for (const area of group[person].excludedAreas) {
      excludedBy.set(area, [...(excludedBy.get(area) ?? []), person]);
    }
  }
  const allowed = PUNE_AREAS.filter((a) => !excludedBy.has(a));

  const anchors: AnchorRef[] = ORDER.flatMap((person) =>
    group[person].anchors.map((a) => ({
      person,
      label: a.label,
      area: a.area ?? areaInText(a.label),
      maxMinutes: a.maxMinutes,
    })),
  );
  const placed = anchors.filter((a): a is AnchorRef & { area: PuneArea } => a.area !== null);

  const reach = new Map(
    placed.map((anchor) => [anchor, PUNE_AREAS.filter((area) => travelMinutes(area, anchor.area) <= anchor.maxMinutes)]),
  );
  const fitsAll = (area: PuneArea) => placed.every((anchor) => reach.get(anchor)!.includes(area));
  const workableAreas = allowed.filter(fitsAll);

  const conflicts: Conflict[] = [];

  if (allowed.length === 0) {
    conflicts.push({ kind: "all_areas_excluded" });
  } else if (workableAreas.length === 0) {
    // 1. A place nothing is close enough to.
    for (const anchor of placed) {
      if (reach.get(anchor)!.length === 0) {
        const quickest = Math.min(...PUNE_AREAS.map((area) => travelMinutes(area, anchor.area)));
        conflicts.push({ kind: "commute_too_tight", anchor, quickest });
      }
    }
    // 2. Two places with no area in reach of both.
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i];
        const b = placed[j];
        const ra = reach.get(a)!;
        const rb = reach.get(b)!;
        if (ra.length && rb.length && !ra.some((area) => rb.includes(area))) {
          conflicts.push({ kind: "commutes_too_far_apart", a, b, minutesApart: travelMinutes(a.area, b.area) });
        }
      }
    }
    // 3. A place whose nearby areas are all ruled out.
    for (const anchor of placed) {
      const nearby = reach.get(anchor)!;
      if (nearby.length && !nearby.some((area) => allowed.includes(area))) {
        conflicts.push({
          kind: "nearby_areas_ruled_out",
          anchor,
          nearby: nearby.map((area) => ({ area, excludedBy: excludedBy.get(area) ?? [] })),
        });
      }
    }
    // 4. Nothing specific explains it: it's the combination.
    if (conflicts.length === 0) conflicts.push({ kind: "no_area_fits_everyone" });
  }

  const commuteClash = conflicts.some((c) => c.kind !== "all_areas_excluded");
  const closestOptions = commuteClash ? closestAreas(allowed, placed) : [];

  return {
    conflicts,
    closestOptions,
    headsUps: headsUps(group, anchors, workableAreas),
    workableAreas,
    groupNeeds: groupNeeds(group, excludedBy),
  };
}

/** Allowed areas ranked by how few extra commute minutes they'd ask of everyone. */
function closestAreas(allowed: PuneArea[], placed: (AnchorRef & { area: PuneArea })[]): AreaOption[] {
  return allowed
    .map((area) => {
      const fits = placed.map((anchor) => {
        const minutes = travelMinutes(area, anchor.area);
        return { anchor, minutes, over: Math.max(0, minutes - anchor.maxMinutes) };
      });
      return { area, fits, totalOver: fits.reduce((sum, f) => sum + f.over, 0) };
    })
    .sort((x, y) => x.totalOver - y.totalOver || maxOver(x) - maxOver(y) || x.area.localeCompare(y.area))
    .slice(0, MAX_OPTIONS);
}

const maxOver = (o: AreaOption) => Math.max(0, ...o.fits.map((f) => f.over));

function headsUps(group: GroupPreferences, anchors: AnchorRef[], workableAreas: PuneArea[]): HeadsUp[] {
  const notes: HeadsUp[] = anchors.filter((a) => a.area === null).map((anchor) => ({ kind: "anchor_without_area", anchor }));

  if (workableAreas.length > 0 && workableAreas.length <= 2) notes.push({ kind: "few_areas", areas: workableAreas });

  const budgets = ORDER.map((person) => ({ person, amount: group[person].maxRent }));
  const lowest = budgets.reduce((lo, b) => (b.amount < lo.amount ? b : lo));
  const combined = budgets.reduce((sum, b) => sum + b.amount, 0);
  const equalSplitMax = lowest.amount * ORDER.length;
  if (combined - equalSplitMax >= BUDGET_SPREAD_THRESHOLD) {
    notes.push({ kind: "budget_spread", lowest, equalSplitMax, combined });
  }

  const mustCount = FEATURE_IDS.filter((f) => ORDER.some((p) => group[p].features[f]?.level === "must_have")).length;
  if (mustCount >= MANY_MUST_HAVES) notes.push({ kind: "many_must_haves", count: mustCount });

  return notes;
}

function groupNeeds(group: GroupPreferences, excludedBy: Map<PuneArea, PersonId[]>): GroupNeeds {
  const mustHaves = FEATURE_IDS.flatMap((feature) => {
    const who = ORDER.filter((p) => group[p].features[feature]?.level === "must_have");
    return who.length ? [{ feature, people: who }] : [];
  });
  const count = Math.max(...ORDER.map((p) => group[p].minBathrooms));
  return {
    mustHaves,
    minBathrooms: { count, people: ORDER.filter((p) => group[p].minBathrooms === count) },
    combinedBudget: ORDER.reduce((sum, p) => sum + group[p].maxRent, 0),
    excludedAreas: PUNE_AREAS.flatMap((area) => (excludedBy.has(area) ? [{ area, people: excludedBy.get(area)! }] : [])),
  };
}
