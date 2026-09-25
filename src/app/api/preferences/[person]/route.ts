import type { NextRequest } from "next/server";
import { createBodySchema, firstError, updateBodySchema } from "@/lib/preferences/schema";
import type { OwnPreferencesResponse } from "@/lib/preferences/types";
import { friendly, json, jsonError, personFrom, readJson } from "@/lib/server/http";
import { AlreadyExistsError, create, exists, getOwn, update } from "@/lib/server/preferences";
import { hasSession, startSession } from "@/lib/server/session";

type Ctx = RouteContext<"/api/preferences/[person]">;

/**
 * GET → this person's own answers, but only with her PIN session.
 * Without it we only say whether she's started ("new") or not ("locked").
 */
export const GET = friendly(async (_req: NextRequest, ctx: Ctx) => {
  const person = personFrom((await ctx.params).person);
  if (!person) return jsonError(404, "We don't know that person.");

  if (!(await exists(person))) return json({ state: "new" } satisfies OwnPreferencesResponse);
  if (!(await hasSession(person))) return json({ state: "locked" } satisfies OwnPreferencesResponse);

  const own = await getOwn(person);
  if (!own) return json({ state: "new" } satisfies OwnPreferencesResponse);
  return json({ state: "unlocked", ...own } satisfies OwnPreferencesResponse);
});

/** POST → first-time submit. Sets her PIN and saves her answers. */
export const POST = friendly(async (req: NextRequest, ctx: Ctx) => {
  const person = personFrom((await ctx.params).person);
  if (!person) return jsonError(404, "We don't know that person.");

  const parsed = createBodySchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, firstError(parsed.error));

  try {
    const saved = await create(person, parsed.data.pin, parsed.data.preferences);
    await startSession(person);
    return json({ state: "unlocked", ...saved } satisfies OwnPreferencesResponse, 201);
  } catch (error) {
    if (error instanceof AlreadyExistsError) {
      return jsonError(409, "These answers were already saved. Enter the PIN to edit them.");
    }
    throw error;
  }
});

/** PUT → edit existing answers. Requires her PIN session. */
export const PUT = friendly(async (req: NextRequest, ctx: Ctx) => {
  const person = personFrom((await ctx.params).person);
  if (!person) return jsonError(404, "We don't know that person.");
  if (!(await hasSession(person))) return jsonError(401, "Please enter your PIN again to save changes.");

  const parsed = updateBodySchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, firstError(parsed.error));

  const saved = await update(person, parsed.data.preferences);
  if (!saved) return jsonError(404, "We couldn't find your answers. Try starting again.");
  return json({ state: "unlocked", ...saved } satisfies OwnPreferencesResponse);
});
