import type { NextRequest } from "next/server";
import { firstError, saveBodySchema } from "@/lib/preferences/schema";
import type { PreferencesResponse } from "@/lib/preferences/types";
import { friendly, json, jsonError, personFrom, readJson } from "@/lib/server/http";
import { getPreferences, savePreferences } from "@/lib/server/preferences";

type Ctx = RouteContext<"/api/preferences/[person]">;

/** GET → her answers, or "new" if she hasn't filled the form yet. */
export const GET = friendly(async (_req: NextRequest, ctx: Ctx) => {
  const person = personFrom((await ctx.params).person);
  if (!person) return jsonError(404, "We don't know that person.");
  const saved = await getPreferences(person);
  return json((saved ? { state: "saved", ...saved } : { state: "new" }) satisfies PreferencesResponse);
});

/** PUT → save her answers (first time or an edit). */
export const PUT = friendly(async (req: NextRequest, ctx: Ctx) => {
  const person = personFrom((await ctx.params).person);
  if (!person) return jsonError(404, "We don't know that person.");

  const parsed = saveBodySchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, firstError(parsed.error));

  const saved = await savePreferences(person, parsed.data.preferences);
  return json({ state: "saved", ...saved } satisfies PreferencesResponse);
});
