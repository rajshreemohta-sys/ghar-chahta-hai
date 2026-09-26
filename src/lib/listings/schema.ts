import { z } from "zod";
import { FEATURE_IDS, PUNE_AREAS, type PuneArea } from "@/config/options";
import { PERSON_IDS, type PersonId } from "@/config/people";
// Importing the preferences schema also applies the app's friendly fallback error message.
import "@/lib/preferences/schema";

/** Validation for a flat, shared by the listing form and the API route. */

export const LISTING_RENT_MIN = 1000;
export const LISTING_RENT_MAX = 500000;
export const FLOOR_MAX = 60;
export const ROOMS_MAX = 6;
export const COMMUTE_ENTRY_MAX = 240;

/** One of the friends' places, as the listing form needs to see it. */
export interface ListingAnchor {
  person: PersonId;
  label: string;
  area: PuneArea | null;
}

const whole = (what: string) => ({ error: `Enter the ${what} as a whole number.` });

export const commuteEntrySchema = z.object({
  person: z.enum(PERSON_IDS),
  anchorLabel: z.string().min(1).max(60),
  minutes: z
    .number({ error: "Add the travel time in minutes." })
    .int(whole("travel time"))
    .min(1, { error: "Travel time should be at least 1 minute." })
    .max(COMMUTE_ENTRY_MAX, { error: `Travel time can be up to ${COMMUTE_ENTRY_MAX} minutes.` }),
});

export const listingSchema = z.object({
  addedBy: z.enum(PERSON_IDS, { error: "Pick who's adding this flat." }),
  nickname: z.string().trim().max(80, { error: "Keep the nickname under 80 characters." }),
  url: z.union([
    z.literal(""),
    z.url({ protocol: /^https?$/, error: "That link doesn't look right. Paste the full address, starting with https://" }).max(500),
  ]),
  rent: z
    .number({ error: "Enter the monthly rent for the whole flat." })
    .int(whole("rent"))
    .min(LISTING_RENT_MIN, { error: "Rent should be at least ₹1,000." })
    .max(LISTING_RENT_MAX, { error: "Rent can be up to ₹5,00,000." }),
  area: z.enum(PUNE_AREAS, { error: "Pick the area the flat is in." }),
  floor: z
    .number({ error: "Enter the floor (0 for ground)." })
    .int(whole("floor"))
    .min(0, { error: "Use 0 for the ground floor." })
    .max(FLOOR_MAX, { error: `Floor can be up to ${FLOOR_MAX}.` }),
  bedrooms: z.number().int().min(1).max(ROOMS_MAX),
  bathrooms: z.number().int().min(1).max(ROOMS_MAX),
  /** Every feature from the shared list, true if the flat has it. */
  features: z.record(z.enum(FEATURE_IDS), z.boolean()),
  commutes: z.array(commuteEntrySchema),
  notes: z.string().trim().max(500, { error: "Keep notes under 500 characters." }),
});

export type ListingInput = z.infer<typeof listingSchema>;
export type CommuteEntry = z.infer<typeof commuteEntrySchema>;

/** Where a flat is in the group's review. Discarding never deletes, so it can be undone. */
export const LISTING_STATUSES = ["queue", "shortlisted", "discarded"] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];
export const statusSchema = z.object({ status: z.enum(LISTING_STATUSES, { error: "That isn't a place a flat can go." }) });

/** A saved flat, as the app reads it back. */
export interface Listing extends ListingInput {
  id: string;
  createdAt: string;
  status: ListingStatus;
}

/**
 * Checks the commute entries match the friends' current places exactly:
 * one entry per place, nothing missing, nothing extra.
 */
export function commutesMatchAnchors(commutes: CommuteEntry[], anchors: ListingAnchor[]): boolean {
  const key = (person: string, label: string) => `${person}\u0000${label}`;
  const expected = new Set(anchors.map((a) => key(a.person, a.label)));
  const given = commutes.map((c) => key(c.person, c.anchorLabel));
  return given.length === expected.size && new Set(given).size === given.length && given.every((k) => expected.has(k));
}

/** "2BHK near Phoenix Mall", or "Flat in Baner" when there's no nickname. */
export function listingName(listing: Pick<ListingInput, "nickname" | "area">): string {
  return listing.nickname || `Flat in ${listing.area}`;
}

export function floorLabel(floor: number): string {
  if (floor === 0) return "Ground floor";
  const suffix = floor % 100 >= 11 && floor % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[floor % 10] ?? "th";
  return `${floor}${suffix} floor`;
}
