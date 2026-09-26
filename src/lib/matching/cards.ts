import type { Listing } from "@/lib/listings/schema";
import { compromiseBreakdown, type Breakdown } from "./compromise";
import { evaluateListing, type Evaluation, type GroupPreferences } from "./evaluate";

/**
 * Everything a flat card needs: the flat, its verdict, and (if it passes)
 * its compromise breakdown. Built on the server; safe to send to the browser
 * because it holds results, not anyone's full preferences.
 */
export interface FlatCardData {
  listing: Listing;
  evaluation: Evaluation;
  breakdown: Breakdown | null;
}

export function buildCard(listing: Listing, group: GroupPreferences): FlatCardData {
  const evaluation = evaluateListing(listing, group);
  const breakdown = evaluation.status === "passes" ? compromiseBreakdown(listing, group, evaluation) : null;
  return { listing, evaluation, breakdown };
}

/**
 * Review order: flats that pass first, best score first; then ruled-out ones.
 * Oldest first within a tie, so nothing gets buried under newer flats.
 */
export function reviewOrder(cards: FlatCardData[]): FlatCardData[] {
  const group = (c: FlatCardData) => (c.evaluation.status === "passes" ? 0 : 1);
  const score = (c: FlatCardData) => (c.evaluation.status === "passes" ? (c.evaluation.score ?? 0) : 0);
  return [...cards].sort(
    (a, b) => group(a) - group(b) || score(b) - score(a) || a.listing.createdAt.localeCompare(b.listing.createdAt),
  );
}
