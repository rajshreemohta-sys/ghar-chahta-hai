import { z } from "zod";
import { FEATURE_IDS, PUNE_AREAS } from "@/config/options";

/**
 * Validation rules shared by the form (for instant feedback)
 * and the API routes (the real gatekeeper).
 */

// Any rule below without its own friendly message falls back to this,
// so nobody ever sees zod's technical wording.
z.config({ customError: () => "Something in your answers doesn't look quite right. Please check and try again." });

export const RENT_MIN = 1000;
export const RENT_MAX = 200000;
export const COMMUTE_MIN = 5;
export const COMMUTE_MAX = 120;
export const MAX_ANCHORS = 3;
export const BATHROOMS_MIN = 1;
export const BATHROOMS_MAX = 4;
/** Above this many must-haves we gently warn (but don't block). */
export const MUST_HAVE_WARNING_THRESHOLD = 5;

export const anchorSchema = z.object({
  label: z
    .string()
    .trim()
    .min(2, { error: "Give this place a short name, like “Office in Hinjewadi”." })
    .max(60, { error: "Keep the name under 60 characters." }),
  maxMinutes: z
    .number({ error: "Add how many minutes you're okay travelling." })
    .int({ error: "Use whole minutes." })
    .min(COMMUTE_MIN, { error: `Commute time should be at least ${COMMUTE_MIN} minutes.` })
    .max(COMMUTE_MAX, { error: `Commute time can be up to ${COMMUTE_MAX} minutes.` }),
  /** Which area the place is in, so the conflict check can estimate travel. Optional. */
  area: z.enum(PUNE_AREAS).nullable().optional(),
});

export const featureChoiceSchema = z.discriminatedUnion("level", [
  z.object({ level: z.literal("must_have") }),
  z.object({ level: z.literal("nice_to_have"), weight: z.enum(["low", "medium", "high"]) }),
  z.object({ level: z.literal("dont_care") }),
]);

export const preferencesSchema = z.object({
  maxRent: z
    .number({ error: "Enter an amount in rupees." })
    .int({ error: "Use a whole rupee amount." })
    .min(RENT_MIN, { error: "Rent contribution should be at least ₹1,000." })
    .max(RENT_MAX, { error: "Rent contribution can be up to ₹2,00,000." }),
  excludedAreas: z
    .array(z.enum(PUNE_AREAS))
    .max(PUNE_AREAS.length - 1, { error: "Leave at least one area open, otherwise no ghar can work!" }),
  anchors: z.array(anchorSchema).max(MAX_ANCHORS, { error: `You can add up to ${MAX_ANCHORS} places.` }),
  minBathrooms: z.number().int().min(BATHROOMS_MIN).max(BATHROOMS_MAX),
  /** Only answered features are stored; a missing feature means "don't care". */
  features: z
    .partialRecord(z.enum(FEATURE_IDS), featureChoiceSchema)
    .refine((f) => Object.keys(f).length > 0, { error: "Answer at least one feature so we know what matters." }),
});

export const pinSchema = z.string().regex(/^\d{4}$/, { error: "Your PIN should be exactly 4 digits." });

export const createBodySchema = z.object({ pin: pinSchema, preferences: preferencesSchema });
export const updateBodySchema = z.object({ preferences: preferencesSchema });
export const unlockBodySchema = z.object({ pin: pinSchema });

export type Anchor = z.infer<typeof anchorSchema>;
export type FeatureChoice = z.infer<typeof featureChoiceSchema>;
export type Preferences = z.infer<typeof preferencesSchema>;

/** First friendly error message from a failed parse. */
export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Something doesn't look quite right. Please check your answers.";
}
