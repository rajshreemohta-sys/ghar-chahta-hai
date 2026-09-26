import "server-only";
import { areaInText } from "@/config/geo";
import { FEATURE_IDS, type FeatureId } from "@/config/options";
import type { PersonId } from "@/config/people";
import type { Listing, ListingAnchor, ListingInput, ListingStatus } from "@/lib/listings/schema";
import { DatabaseError, getGroupIfComplete } from "./preferences";
import { db } from "./supabase";

const TABLE = "listings";

interface Row {
  id: string;
  added_by: PersonId;
  nickname: string | null;
  url: string | null;
  rent: number;
  area: Listing["area"];
  floor: number;
  bedrooms: number;
  bathrooms: number;
  features: Listing["features"];
  commutes: Listing["commutes"];
  notes: string | null;
  created_at: string;
  status: ListingStatus;
}

const COLUMNS = "id, added_by, nickname, url, rent, area, floor, bedrooms, bathrooms, features, commutes, notes, created_at, status";

function fromRow(r: Row): Listing {
  return {
    id: r.id,
    addedBy: r.added_by,
    nickname: r.nickname ?? "",
    url: r.url ?? "",
    rent: r.rent,
    area: r.area,
    floor: r.floor,
    bedrooms: r.bedrooms,
    bathrooms: r.bathrooms,
    features: r.features,
    commutes: r.commutes,
    notes: r.notes ?? "",
    createdAt: r.created_at,
    status: r.status,
  };
}

function fail(context: string, error: unknown): never {
  console.error(`[listings] ${context}`, error);
  throw new DatabaseError(context);
}

export type AnchorsResult =
  | {
      complete: true;
      anchors: ListingAnchor[];
      /** Features that are someone's must-have: the ones worth asking about if an ad doesn't say. */
      mustHaves: FeatureId[];
      /** The most bathrooms anyone needs. */
      minBathrooms: number;
    }
  | { complete: false; waitingFor: PersonId[] };

/**
 * Everyone's places (label + area only), so a flat's commutes can be filled in.
 * Only available once all three have submitted, like the conflict check.
 */
export async function getListingAnchors(): Promise<AnchorsResult> {
  const result = await getGroupIfComplete();
  if (!result.complete) return result;
  const everyone = Object.values(result.group);
  const anchors = (Object.keys(result.group) as PersonId[]).flatMap((person) =>
    result.group[person].anchors.map((a) => ({ person, label: a.label, area: a.area ?? areaInText(a.label) })),
  );
  const mustHaves = FEATURE_IDS.filter((f) => everyone.some((p) => p.features[f]?.level === "must_have"));
  const minBathrooms = Math.max(...everyone.map((p) => p.minBathrooms));
  return { complete: true, anchors, mustHaves, minBathrooms };
}

export async function createListing(input: ListingInput): Promise<Listing> {
  const { data, error } = await db()
    .from(TABLE)
    .insert({
      added_by: input.addedBy,
      nickname: input.nickname || null,
      url: input.url || null,
      rent: input.rent,
      area: input.area,
      floor: input.floor,
      bedrooms: input.bedrooms,
      bathrooms: input.bathrooms,
      features: input.features,
      commutes: input.commutes,
      notes: input.notes || null,
    })
    .select(COLUMNS)
    .single<Row>();
  if (error) fail("createListing", error);
  return fromRow(data);
}

/** All flats (optionally only those with one status), newest first. */
export async function listListings(status?: ListingStatus): Promise<Listing[]> {
  let query = db().from(TABLE).select(COLUMNS).order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);
  const { data, error } = await query.returns<Row[]>();
  if (error) fail("listListings", error);
  return (data ?? []).map(fromRow);
}

/** Moves a flat to the queue, the shortlist, or the discard pile. Returns false if it doesn't exist. */
export async function setListingStatus(id: string, status: ListingStatus): Promise<boolean> {
  const { data, error } = await db()
    .from(TABLE)
    .update({ status, status_changed_at: new Date().toISOString() })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) fail("setListingStatus", error);
  return data !== null;
}
