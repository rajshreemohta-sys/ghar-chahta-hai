import { travelMinutes } from "@/config/geo";
import { FEATURE_IDS, type FeatureId, type PuneArea } from "@/config/options";
import type { PersonId } from "@/config/people";
import { parseNumber } from "@/lib/preferences/draft";
import { firstError } from "@/lib/preferences/schema";
import type { ExtractedListing } from "./extracted";
import { listingSchema, type ListingAnchor, type ListingInput } from "./schema";

/** The listing form's working copy. Numbers stay as text while typing. */
export interface ListingDraft {
  addedBy: PersonId | null;
  nickname: string;
  url: string;
  rent: string;
  area: PuneArea | "";
  floor: string;
  bedrooms: number;
  bathrooms: number;
  features: Record<FeatureId, boolean>;
  commutes: {
    person: PersonId;
    anchorLabel: string;
    minutes: string;
    /** false while it's still our estimate; true once someone types a real time. */
    edited: boolean;
  }[];
  notes: string;
}

export function emptyListingDraft(anchors: ListingAnchor[], addedBy: PersonId | null = null): ListingDraft {
  return {
    addedBy,
    nickname: "",
    url: "",
    rent: "",
    area: "",
    floor: "",
    bedrooms: 3,
    bathrooms: 2,
    features: Object.fromEntries(FEATURE_IDS.map((id) => [id, false])) as Record<FeatureId, boolean>,
    commutes: anchors.map((a) => ({ person: a.person, anchorLabel: a.label, minutes: "", edited: false })),
    notes: "",
  };
}

/** Rough travel estimate from a flat's area to a place, if we know where both are. */
export function estimateMinutes(flatArea: PuneArea | "", anchor: ListingAnchor): number | null {
  return flatArea && anchor.area ? travelMinutes(flatArea, anchor.area) : null;
}

/** Sets the flat's area and refreshes estimates, keeping any times someone typed in. */
export function withArea(draft: ListingDraft, area: PuneArea | "", anchors: ListingAnchor[]): ListingDraft {
  return {
    ...draft,
    area,
    commutes: draft.commutes.map((c, i) => {
      if (c.edited) return c;
      const estimate = estimateMinutes(area, anchors[i]);
      return { ...c, minutes: estimate === null ? "" : String(estimate) };
    }),
  };
}

export function toListingInput(draft: ListingDraft) {
  return {
    addedBy: draft.addedBy,
    nickname: draft.nickname.trim(),
    url: draft.url.trim(),
    rent: parseNumber(draft.rent),
    area: draft.area,
    floor: parseNumber(draft.floor),
    bedrooms: draft.bedrooms,
    bathrooms: draft.bathrooms,
    features: draft.features,
    commutes: draft.commutes.map((c) => ({ person: c.person, anchorLabel: c.anchorLabel, minutes: parseNumber(c.minutes) })),
    notes: draft.notes.trim(),
  };
}

/** Field → first friendly error. Commute fields are keyed "commutes.0", "commutes.1", … */
export type ListingErrors = Partial<Record<string, string>>;

export function validateListing(draft: ListingDraft): { ok: true; input: ListingInput } | { ok: false; errors: ListingErrors; first: string } {
  const result = listingSchema.safeParse(toListingInput(draft));
  if (result.success) return { ok: true, input: result.data };
  const errors: ListingErrors = {};
  for (const issue of result.error.issues) {
    const [field, index] = issue.path;
    const key = field === "commutes" && typeof index === "number" ? `commutes.${index}` : String(field);
    errors[key] ??= issue.message;
  }
  return { ok: false, errors, first: firstError(result.error) };
}

/** Fields the confirm screen must ask for because the ad didn't say. */
export type MissingField = "rent" | "area" | "floor" | "bathrooms";

export interface ConfirmPlan {
  draft: ListingDraft;
  /** Someone's must-have that the ad doesn't mention: ask yes/no. */
  mustAsk: FeatureId[];
  /** Not mentioned and nobody's must-have: counted as "no", and shown so it's not hidden. */
  notMentioned: FeatureId[];
  missing: MissingField[];
}

/** Turns what the AI read into a pre-filled draft, and works out what still needs asking. */
export function planFromExtracted(
  extracted: ExtractedListing,
  anchors: ListingAnchor[],
  addedBy: PersonId,
  mustHaves: FeatureId[],
  minBathrooms: number,
): ConfirmPlan {
  const base = emptyListingDraft(anchors, addedBy);
  const features = Object.fromEntries(FEATURE_IDS.map((f) => [f, extracted.features[f] === "yes"])) as Record<FeatureId, boolean>;
  const unknown = (f: FeatureId) => extracted.features[f] === "not_mentioned";
  // A ground-floor flat already meets a lift must-have, so don't ask.
  const mustAsk = mustHaves.filter((f) => unknown(f) && !(f === "lift" && extracted.floor === 0));

  const draft = withArea(
    {
      ...base,
      nickname: extracted.nickname,
      url: extracted.url,
      rent: extracted.rent === null ? "" : String(extracted.rent),
      floor: extracted.floor === null ? "" : String(extracted.floor),
      bedrooms: extracted.bedrooms ?? base.bedrooms,
      bathrooms: extracted.bathrooms ?? base.bathrooms,
      features,
      notes: extracted.notes,
    },
    extracted.area ?? "",
    anchors,
  );

  const missing: MissingField[] = [];
  if (extracted.rent === null) missing.push("rent");
  if (extracted.area === null) missing.push("area");
  if (extracted.floor === null) missing.push("floor");
  // Only worth asking when someone needs more than one bathroom.
  if (extracted.bathrooms === null && minBathrooms > 1) missing.push("bathrooms");

  return { draft, mustAsk, notMentioned: FEATURE_IDS.filter((f) => unknown(f) && !mustAsk.includes(f)), missing };
}
