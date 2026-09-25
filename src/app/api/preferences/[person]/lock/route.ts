import type { NextRequest } from "next/server";
import { friendly, json, jsonError, personFrom } from "@/lib/server/http";
import { endSession } from "@/lib/server/session";

/** POST → locks this person's answers again on this device. */
export const POST = friendly(async (_req: NextRequest, ctx: RouteContext<"/api/preferences/[person]/lock">) => {
  const person = personFrom((await ctx.params).person);
  if (!person) return jsonError(404, "We don't know that person.");
  await endSession(person);
  return json({ ok: true });
});
