import "server-only";
import type { PersonId } from "@/config/people";
import type { ListingStatus } from "@/lib/listings/schema";
import { buildCard, reviewOrder, type FlatCardData } from "@/lib/matching/cards";
import { listListings } from "./listings";
import { getGroupIfComplete } from "./preferences";

export type CardsResult = { complete: true; cards: FlatCardData[] } | { complete: false; waitingFor: PersonId[] };

/** Checked cards for one status, in review order. Needs all three friends' answers. */
export async function getCards(status: ListingStatus): Promise<CardsResult> {
  const [group, listings] = await Promise.all([getGroupIfComplete(), listListings(status)]);
  if (!group.complete) return group;
  return { complete: true, cards: reviewOrder(listings.map((l) => buildCard(l, group.group))) };
}
