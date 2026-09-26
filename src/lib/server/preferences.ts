import "server-only";
import { people, type PersonId } from "@/config/people";
import type { Preferences } from "@/lib/preferences/schema";
import type { PersonStatus } from "@/lib/preferences/types";
import { db } from "./supabase";

/** All database access for preferences lives here. */

const TABLE = "preferences";

/** Thrown for any database failure; routes turn it into a friendly message. */
export class DatabaseError extends Error {}

interface Row {
  person: PersonId;
  max_rent: number;
  excluded_areas: Preferences["excludedAreas"];
  anchors: Preferences["anchors"];
  features: Preferences["features"];
  min_bathrooms: number;
  submitted_at: string;
  updated_at: string;
}

const COLUMNS = "person, max_rent, excluded_areas, anchors, features, min_bathrooms, submitted_at, updated_at";

function toRow(prefs: Preferences) {
  return {
    max_rent: prefs.maxRent,
    excluded_areas: prefs.excludedAreas,
    anchors: prefs.anchors,
    features: prefs.features,
    min_bathrooms: prefs.minBathrooms,
  };
}

function fromRow(row: Row) {
  return {
    preferences: {
      maxRent: row.max_rent,
      excludedAreas: row.excluded_areas,
      anchors: row.anchors,
      features: row.features,
      minBathrooms: row.min_bathrooms,
    } satisfies Preferences,
    submittedAt: row.submitted_at,
    updatedAt: row.updated_at,
  };
}

function fail(context: string, error: unknown): never {
  console.error(`[preferences] ${context}`, error);
  throw new DatabaseError(context);
}

/** Who has finished, and nothing more. */
export async function getStatuses(): Promise<PersonStatus[]> {
  const { data, error } = await db().from(TABLE).select("person");
  if (error) fail("getStatuses", error);
  const done = new Set((data ?? []).map((r) => r.person));
  return people.map((p) => ({ person: p.id, done: done.has(p.id) }));
}

export type GroupResult =
  | { complete: true; group: Record<PersonId, Preferences> }
  | { complete: false; waitingFor: PersonId[] };

/**
 * Everyone's answers, but ONLY once all three have submitted. Before that,
 * just who we're still waiting for. Used by the conflict check (server-side).
 */
export async function getGroupIfComplete(): Promise<GroupResult> {
  const { data, error } = await db().from(TABLE).select(COLUMNS).returns<Row[]>();
  if (error) fail("getGroupIfComplete", error);
  const rows = new Map((data ?? []).map((r) => [r.person, r]));
  const waitingFor = people.map((p) => p.id).filter((id) => !rows.has(id));
  if (waitingFor.length) return { complete: false, waitingFor };
  const group = Object.fromEntries(people.map((p) => [p.id, fromRow(rows.get(p.id)!).preferences]));
  return { complete: true, group: group as Record<PersonId, Preferences> };
}

export async function getPreferences(person: PersonId) {
  const { data, error } = await db().from(TABLE).select(COLUMNS).eq("person", person).maybeSingle<Row>();
  if (error) fail("getPreferences", error);
  return data ? fromRow(data) : null;
}

/** Saves her answers: creates her row the first time, updates it after that. */
export async function savePreferences(person: PersonId, prefs: Preferences) {
  const { data, error } = await db()
    .from(TABLE)
    .upsert({ person, ...toRow(prefs), updated_at: new Date().toISOString() }, { onConflict: "person" })
    .select(COLUMNS)
    .single<Row>();
  if (error) fail("savePreferences", error);
  return fromRow(data);
}
