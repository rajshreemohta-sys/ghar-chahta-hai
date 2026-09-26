import type { NextRequest } from "next/server";
import { commutesMatchAnchors, listingSchema } from "@/lib/listings/schema";
import { firstError } from "@/lib/preferences/schema";
import { friendly, json, jsonError, readJson } from "@/lib/server/http";
import { createListing, getListingAnchors } from "@/lib/server/listings";

/** POST → add a flat. Anyone can add one, once all three have shared their preferences. */
export const POST = friendly(async (req: NextRequest) => {
  const parsed = listingSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, firstError(parsed.error));

  const context = await getListingAnchors();
  if (!context.complete) {
    return jsonError(409, "Flats can be added once all three of you have shared your preferences.");
  }
  if (!commutesMatchAnchors(parsed.data.commutes, context.anchors)) {
    return jsonError(409, "Someone's places changed while you were filling this in. Please reload the page and check the travel times.");
  }

  const listing = await createListing(parsed.data);
  return json({ listing }, 201);
});
