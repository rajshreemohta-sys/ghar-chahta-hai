/**
 * Shared option lists. The preference form and (later) the listing form
 * both read from here, so a flat's features and area always line up
 * exactly with what each friend asked for.
 *
 * To extend: add an entry to the list. Keep existing `id`s stable —
 * they are what gets saved in the database. `missing` is how we say a
 * flat doesn't have it (used when a flat is ruled out).
 */

export const FEATURES = [
  { id: "lift", label: "Lift", emoji: "🛗", missing: "No lift" },
  { id: "parking", label: "Parking", emoji: "🚗", missing: "No parking" },
  { id: "pet_friendly", label: "Pet-friendly", emoji: "🐾", missing: "Not pet-friendly" },
  { id: "furnished", label: "Furnished", emoji: "🛋️", missing: "Not furnished" },
  { id: "balcony", label: "Balcony", emoji: "🪴", missing: "No balcony" },
  { id: "gated_society", label: "Gated society", emoji: "🏘️", missing: "Not in a gated society" },
  { id: "power_backup", label: "Power backup", emoji: "🔋", missing: "No power backup" },
  { id: "near_metro", label: "Near metro", emoji: "🚇", missing: "Not near the metro" },
  { id: "attached_bathrooms", label: "Attached bathroom for each bedroom", emoji: "🛁", missing: "Not every bedroom has an attached bathroom" },
  { id: "washing_machine", label: "Washing machine", emoji: "🧺", missing: "No washing machine" },
  { id: "ac", label: "AC", emoji: "❄️", missing: "No AC" },
  { id: "separate_kitchen", label: "Separate kitchen space", emoji: "🍳", missing: "No separate kitchen" },
] as const;

export type FeatureId = (typeof FEATURES)[number]["id"];
export const FEATURE_IDS = FEATURES.map((f) => f.id) as [FeatureId, ...FeatureId[]];

export function featureMissingText(id: FeatureId): string {
  return FEATURES.find((f) => f.id === id)?.missing ?? `No ${featureLabel(id).toLowerCase()}`;
}

export function featureLabel(id: FeatureId): string {
  return FEATURES.find((f) => f.id === id)?.label ?? id;
}

export const PUNE_AREAS = [
  "Aundh",
  "Balewadi",
  "Baner",
  "Bavdhan",
  "Deccan",
  "Hadapsar",
  "Hinjewadi",
  "Kalyani Nagar",
  "Karve Nagar",
  "Kharadi",
  "Koregaon Park",
  "Kothrud",
  "Magarpatta",
  "Pashan",
  "Pimple Saudagar",
  "Shivaji Nagar",
  "Viman Nagar",
  "Wakad",
  "Warje",
  "Yerawada",
] as const;

export type PuneArea = (typeof PUNE_AREAS)[number];

/** How strongly a nice-to-have matters. Scoring later uses low=1, medium=2, high=3. */
export const WEIGHTS = [
  { id: "low", label: "A little" },
  { id: "medium", label: "Quite a bit" },
  { id: "high", label: "A lot" },
] as const;

export type Weight = (typeof WEIGHTS)[number]["id"];

export function weightLabel(id: Weight): string {
  return WEIGHTS.find((w) => w.id === id)?.label ?? id;
}
