import "server-only";
import { people, type PersonId } from "@/config/people";
import type { Preferences } from "@/lib/preferences/schema";
import type { PersonStatus } from "@/lib/preferences/types";
import { hashPin, verifyPin } from "./pin";
import { db } from "./supabase";

/**
 * All database access for preferences lives here. Every function is
 * scoped to ONE person; nothing returns another person's answers.
 */

const TABLE = "preferences";
const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 10;

/** Thrown for any database failure; routes turn it into a friendly message. */
export class DatabaseError extends Error {}

/** Thrown when creating a row that already exists. */
export class AlreadyExistsError extends Error {}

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

const PUBLIC_COLUMNS = "person, max_rent, excluded_areas, anchors, features, min_bathrooms, submitted_at, updated_at";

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
  const { data, error } = await db().from(TABLE).select(PUBLIC_COLUMNS).returns<Row[]>();
  if (error) fail("getGroupIfComplete", error);
  const rows = new Map((data ?? []).map((r) => [r.person, r]));
  const waitingFor = people.map((p) => p.id).filter((id) => !rows.has(id));
  if (waitingFor.length) return { complete: false, waitingFor };
  const group = Object.fromEntries(people.map((p) => [p.id, fromRow(rows.get(p.id)!).preferences]));
  return { complete: true, group: group as Record<PersonId, Preferences> };
}

export async function exists(person: PersonId): Promise<boolean> {
  const { data, error } = await db().from(TABLE).select("person").eq("person", person).maybeSingle();
  if (error) fail("exists", error);
  return data !== null;
}

export async function getOwn(person: PersonId) {
  const { data, error } = await db().from(TABLE).select(PUBLIC_COLUMNS).eq("person", person).maybeSingle<Row>();
  if (error) fail("getOwn", error);
  return data ? fromRow(data) : null;
}

export async function create(person: PersonId, pin: string, prefs: Preferences) {
  const { data, error } = await db()
    .from(TABLE)
    .insert({ person, ...toRow(prefs), pin_hash: await hashPin(pin) })
    .select(PUBLIC_COLUMNS)
    .single<Row>();
  if (error?.code === "23505") throw new AlreadyExistsError(person);
  if (error) fail("create", error);
  return fromRow(data);
}

export async function update(person: PersonId, prefs: Preferences) {
  const { data, error } = await db()
    .from(TABLE)
    .update({ ...toRow(prefs), updated_at: new Date().toISOString() })
    .eq("person", person)
    .select(PUBLIC_COLUMNS)
    .maybeSingle<Row>();
  if (error) fail("update", error);
  return data ? fromRow(data) : null;
}

export type PinCheck =
  | { ok: true }
  | { ok: false; reason: "no_row" }
  | { ok: false; reason: "wrong"; attemptsLeft: number }
  | { ok: false; reason: "locked"; minutesLeft: number };

/** Checks a PIN, counting wrong attempts and pausing after too many. */
export async function checkPin(person: PersonId, pin: string): Promise<PinCheck> {
  const { data, error } = await db()
    .from(TABLE)
    .select("pin_hash, failed_pin_attempts, locked_until")
    .eq("person", person)
    .maybeSingle<{ pin_hash: string; failed_pin_attempts: number; locked_until: string | null }>();
  if (error) fail("checkPin", error);
  if (!data) return { ok: false, reason: "no_row" };

  const lockedMs = data.locked_until ? new Date(data.locked_until).getTime() - Date.now() : 0;
  if (lockedMs > 0) return { ok: false, reason: "locked", minutesLeft: Math.ceil(lockedMs / 60000) };

  if (await verifyPin(pin, data.pin_hash)) {
    if (data.failed_pin_attempts > 0) {
      await db().from(TABLE).update({ failed_pin_attempts: 0, locked_until: null }).eq("person", person);
    }
    return { ok: true };
  }

  const attempts = data.failed_pin_attempts + 1;
  const locking = attempts >= MAX_PIN_ATTEMPTS;
  const { error: updateError } = await db()
    .from(TABLE)
    .update({
      failed_pin_attempts: locking ? 0 : attempts,
      locked_until: locking ? new Date(Date.now() + LOCKOUT_MINUTES * 60000).toISOString() : null,
    })
    .eq("person", person);
  if (updateError) fail("checkPin:record", updateError);

  return locking
    ? { ok: false, reason: "locked", minutesLeft: LOCKOUT_MINUTES }
    : { ok: false, reason: "wrong", attemptsLeft: MAX_PIN_ATTEMPTS - attempts };
}
