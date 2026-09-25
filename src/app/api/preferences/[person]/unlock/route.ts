import type { NextRequest } from "next/server";
import { firstError, unlockBodySchema } from "@/lib/preferences/schema";
import { friendly, json, jsonError, personFrom, readJson } from "@/lib/server/http";
import { checkPin } from "@/lib/server/preferences";
import { startSession } from "@/lib/server/session";

/** POST { pin } → unlocks this person's own answers for a couple of hours. */
export const POST = friendly(async (req: NextRequest, ctx: RouteContext<"/api/preferences/[person]/unlock">) => {
  const person = personFrom((await ctx.params).person);
  if (!person) return jsonError(404, "We don't know that person.");

  const parsed = unlockBodySchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, firstError(parsed.error));

  const result = await checkPin(person, parsed.data.pin);
  if (result.ok) {
    await startSession(person);
    return json({ ok: true });
  }

  switch (result.reason) {
    case "no_row":
      return jsonError(404, "There's nothing saved yet, so there's no PIN to enter.");
    case "locked":
      return jsonError(
        429,
        `Too many tries. Take a breather and try again in ${result.minutesLeft} minute${result.minutesLeft === 1 ? "" : "s"}.`,
      );
    case "wrong":
      return jsonError(
        401,
        result.attemptsLeft === 1
          ? "That PIN didn't match. One more try before a short pause."
          : `That PIN didn't match. ${result.attemptsLeft} tries left.`,
      );
  }
});
