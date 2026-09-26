import { areaInText } from "@/config/geo";
import type { FeatureId, PuneArea } from "@/config/options";
import {
  anchorSchema,
  firstError,
  MUST_HAVE_WARNING_THRESHOLD,
  preferencesSchema,
  type FeatureChoice,
  type Preferences,
} from "./schema";

/**
 * The form's working copy. Numbers are kept as text while typing,
 * then converted and validated with the shared schema.
 */
export interface Draft {
  maxRent: string;
  excludedAreas: PuneArea[];
  anchors: { label: string; maxMinutes: string; area: PuneArea | null }[];
  minBathrooms: number;
  features: Partial<Record<FeatureId, FeatureChoice>>;
}

/** A change to the draft, either fixed or computed from the latest draft. */
export type DraftPatch = Partial<Draft> | ((current: Draft) => Partial<Draft>);

export const emptyDraft: Draft = {
  maxRent: "",
  excludedAreas: [],
  anchors: [],
  minBathrooms: 1,
  features: {},
};

export function draftFrom(prefs: Preferences): Draft {
  return {
    maxRent: String(prefs.maxRent),
    excludedAreas: prefs.excludedAreas,
    // Older answers have no area; fill it in from the label when we can ("Office in Hinjewadi").
    anchors: prefs.anchors.map((a) => ({
      label: a.label,
      maxMinutes: String(a.maxMinutes),
      area: a.area ?? areaInText(a.label),
    })),
    minBathrooms: prefs.minBathrooms,
    features: prefs.features,
  };
}

/** "18,000" or "₹18000" → 18000; blank → NaN so validation says "enter an amount". */
export function parseNumber(text: string): number {
  const digits = text.replace(/[^\d]/g, "");
  return digits === "" ? Number.NaN : Number(digits);
}

export function toPreferences(draft: Draft): Preferences {
  return {
    maxRent: parseNumber(draft.maxRent),
    excludedAreas: draft.excludedAreas,
    anchors: draft.anchors.map((a) => ({ label: a.label.trim(), maxMinutes: parseNumber(a.maxMinutes), area: a.area })),
    minBathrooms: draft.minBathrooms,
    features: draft.features,
  };
}

export function countMustHaves(draft: Draft): number {
  return Object.values(draft.features).filter((c) => c?.level === "must_have").length;
}

export const tooManyMustHaves = (draft: Draft) => countMustHaves(draft) > MUST_HAVE_WARNING_THRESHOLD;

const shape = preferencesSchema.shape;

/** Friendly error for one step, or null when it's fine to move on. */
export const validateStep = {
  budget(draft: Draft): string | null {
    const r = shape.maxRent.safeParse(parseNumber(draft.maxRent));
    return r.success ? null : firstError(r.error);
  },
  areas(draft: Draft): string | null {
    const r = shape.excludedAreas.safeParse(draft.excludedAreas);
    return r.success ? null : firstError(r.error);
  },
  /** One message per anchor (null = fine). */
  anchors(draft: Draft): (string | null)[] {
    return toPreferences(draft).anchors.map((a) => {
      const r = anchorSchema.safeParse(a);
      return r.success ? null : firstError(r.error);
    });
  },
  flat(draft: Draft): string | null {
    const r = shape.features.safeParse(draft.features);
    return r.success ? null : firstError(r.error);
  },
  all(draft: Draft): string | null {
    const r = preferencesSchema.safeParse(toPreferences(draft));
    return r.success ? null : firstError(r.error);
  },
};
