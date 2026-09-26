import type { NextRequest } from "next/server";
import { statusSchema } from "@/lib/listings/schema";
import { firstError } from "@/lib/preferences/schema";
import { friendly, json, jsonError, readJson } from "@/lib/server/http";
import { setListingStatus } from "@/lib/server/listings";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** PATCH { status } → shortlist, discard, or send a flat back to review. */
export const PATCH = friendly(async (req: NextRequest, ctx: RouteContext<"/api/listings/[id]">) => {
  const { id } = await ctx.params;
  if (!UUID.test(id)) return jsonError(404, "We couldn't find that flat. It may have been removed.");

  const parsed = statusSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, firstError(parsed.error));

  const found = await setListingStatus(id, parsed.data.status);
  if (!found) return jsonError(404, "We couldn't find that flat. It may have been removed.");
  return json({ id, status: parsed.data.status });
});
