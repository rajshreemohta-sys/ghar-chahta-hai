import type { PersonId } from "@/config/people";
import type { Preferences } from "./schema";
import type { OwnPreferencesResponse, PersonStatus } from "./types";

/**
 * Browser-side helpers for the preference routes. Every call resolves
 * to either data or a friendly error message; nothing throws.
 */
export type Result<T> = { ok: true; data: T } | { ok: false; error: string; status?: number };

const TIMEOUT_MS = 12000;
const OFFLINE = "We couldn't connect just now. Check your internet and try again.";

async function request<T>(url: string, init?: RequestInit): Promise<Result<T>> {
  try {
    const res = await fetch(url, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, status: res.status, error: body?.error ?? "Something went wrong on our side. Please try again." };
    }
    return { ok: true, data: body as T };
  } catch {
    return { ok: false, error: OFFLINE };
  }
}

const base = (person: PersonId) => `/api/preferences/${person}`;

export const preferencesApi = {
  statuses: () => request<{ statuses: PersonStatus[] }>("/api/status"),
  load: (person: PersonId) => request<OwnPreferencesResponse>(base(person)),
  unlock: (person: PersonId, pin: string) =>
    request<{ ok: true }>(`${base(person)}/unlock`, { method: "POST", body: JSON.stringify({ pin }) }),
  lock: (person: PersonId) => request<{ ok: true }>(`${base(person)}/lock`, { method: "POST" }),
  create: (person: PersonId, pin: string, preferences: Preferences) =>
    request<OwnPreferencesResponse>(base(person), { method: "POST", body: JSON.stringify({ pin, preferences }) }),
  update: (person: PersonId, preferences: Preferences) =>
    request<OwnPreferencesResponse>(base(person), { method: "PUT", body: JSON.stringify({ preferences }) }),
};
