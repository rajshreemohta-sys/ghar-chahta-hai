/**
 * Shared option lists. The preference form and (later) the listing form
 * both read from here, so a flat's features and area always line up
 * exactly with what each friend asked for.
 *
 * To extend: add an entry to the list. Keep existing `id`s stable —
 * they are what gets saved in the database.
 */

export const FEATURES = [
  { id: "lift", label: "Lift", emoji: "🛗" },
  { id: "parking", label: "Parking", emoji: "🚗" },
  { id: "pet_friendly", label: "Pet-friendly", emoji: "🐾" },
  { id: "furnished", label: "Furnished", emoji: "🛋️" },
  { id: "balcony", label: "Balcony", emoji: "🪴" },
  { id: "gated_society", label: "Gated society", emoji: "🏘️" },
  { id: "power_backup", label: "Power backup", emoji: "🔋" },
  { id: "near_metro", label: "Near metro", emoji: "🚇" },
  { id: "attached_bathrooms", label: "Attached bathroom for each bedroom", emoji: "🛁" },
  { id: "washing_machine", label: "Washing machine", emoji: "🧺" },
  { id: "ac", label: "AC", emoji: "❄️" },
  { id: "separate_kitchen", label: "Separate kitchen space", emoji: "🍳" },
] as const;

export type FeatureId = (typeof FEATURES)[number]["id"];
export const FEATURE_IDS = FEATURES.map((f) => f.id) as [FeatureId, ...FeatureId[]];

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
