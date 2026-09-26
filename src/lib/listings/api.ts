import type { ListingStatus } from "./schema";

/** Browser-side: move a flat to the queue, shortlist or discard pile. Never throws. */
export async function setFlatStatus(id: string, status: ListingStatus): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch(`/api/listings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
      signal: AbortSignal.timeout(12000),
    });
    if (res.ok) return { ok: true };
    const body = await res.json().catch(() => null);
    return { ok: false, error: body?.error ?? "Something went wrong on our side. Please try again." };
  } catch {
    return { ok: false, error: "We couldn't connect just now. Check your internet and try again." };
  }
}
