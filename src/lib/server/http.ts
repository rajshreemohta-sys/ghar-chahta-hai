import "server-only";
import { getPerson, type PersonId } from "@/config/people";
import { NotConfiguredError } from "./env";
import { DatabaseError } from "./preferences";

export function jsonError(status: number, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Resolves the [person] segment, or null if it isn't one of the three. */
export function personFrom(id: string): PersonId | null {
  return getPerson(id)?.id ?? null;
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/** Wraps a route so infrastructure failures become friendly messages, never stack traces. */
export function friendly<Args extends unknown[]>(handler: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof NotConfiguredError) {
        console.error("[config]", error.message);
        return jsonError(503, "The app isn't fully set up yet. Please try again a little later.");
      }
      if (!(error instanceof DatabaseError)) console.error("[api]", error);
      return jsonError(503, "We couldn't reach our saved answers just now. Please try again in a moment.");
    }
  };
}
