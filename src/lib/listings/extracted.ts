import { z } from "zod";
import { FEATURE_IDS, PUNE_AREAS, type FeatureId, type PuneArea } from "@/config/options";

/**
 * What the AI reads out of a listing link or screenshot. Anything the ad
 * doesn't say stays unknown; the confirm screen asks about the ones that matter.
 */

export const FEATURE_ANSWERS = ["yes", "no", "not_mentioned"] as const;
export type FeatureAnswer = (typeof FEATURE_ANSWERS)[number];

/** The exact shape we ask the model for. -1 / 0 / "unknown" mean "the ad doesn't say". */
export const modelOutputSchema = z.object({
  isRentalListing: z.boolean(),
  rent: z.number().int(),
  deposit: z.number().int(),
  locality: z.string(),
  area: z.enum([...PUNE_AREAS, "other", "unknown"]),
  floor: z.number().int(),
  bedrooms: z.number().int(),
  bathrooms: z.number().int(),
  features: z.object(Object.fromEntries(FEATURE_IDS.map((f) => [f, z.enum(FEATURE_ANSWERS)])) as Record<FeatureId, z.ZodEnum<{ yes: "yes"; no: "no"; not_mentioned: "not_mentioned" }>>),
  nickname: z.string(),
  notes: z.string(),
});
export type ModelOutput = z.infer<typeof modelOutputSchema>;

/** Cleaned-up result the form uses. null = the ad didn't say. */
export interface ExtractedListing {
  rent: number | null;
  area: PuneArea | null;
  /** Where the ad says it is, in its own words (shown if we couldn't match an area). */
  locality: string | null;
  floor: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  features: Record<FeatureId, FeatureAnswer>;
  nickname: string;
  notes: string;
  /** The listing link, when it came from one. */
  url: string;
}

const inRange = (n: number, min: number, max: number) => (Number.isInteger(n) && n >= min && n <= max ? n : null);

export function cleanModelOutput(out: ModelOutput, url = ""): ExtractedListing {
  const depositNote = out.deposit > 0 ? `Deposit ₹${out.deposit.toLocaleString("en-IN")}. ` : "";
  return {
    rent: inRange(out.rent, 1000, 500000),
    area: out.area === "other" || out.area === "unknown" ? null : out.area,
    locality: out.locality.trim() || null,
    floor: inRange(out.floor, 0, 60),
    bedrooms: inRange(out.bedrooms, 1, 6),
    bathrooms: inRange(out.bathrooms, 1, 6),
    features: out.features,
    nickname: out.nickname.trim().slice(0, 80),
    notes: (depositNote + out.notes.trim()).slice(0, 500),
    url,
  };
}
