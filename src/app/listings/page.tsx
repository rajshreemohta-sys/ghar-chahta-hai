import type { Metadata } from "next";
import { connection } from "next/server";
import { FlatCard } from "@/components/flats/FlatCard";
import { FlatsPage } from "@/components/flats/FlatsPage";
import { Card, Notice } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { Listing, ListingStatus } from "@/lib/listings/schema";
import { buildCard, reviewOrder, type FlatCardData } from "@/lib/matching/cards";
import { listListings } from "@/lib/server/listings";
import { getGroupIfComplete } from "@/lib/server/preferences";

export const metadata: Metadata = { title: "Flats · ghar chahta hai" };

type Loaded = { cards: FlatCardData[] } | { unchecked: Listing[] };

/** All flats, checked on the server once all three have shared their preferences. */
async function load(): Promise<Loaded | null> {
  try {
    const [listings, group] = await Promise.all([listListings(), getGroupIfComplete()]);
    if (!group.complete) return { unchecked: listings };
    return { cards: reviewOrder(listings.map((l) => buildCard(l, group.group))) };
  } catch {
    return null;
  }
}

const STATUS: Record<ListingStatus, { label: string; className: string }> = {
  queue: { label: "Waiting for review", className: "bg-cream-deep text-cocoa-soft" },
  shortlisted: { label: "♡ Shortlisted", className: "bg-sage-soft text-sage-deep" },
  discarded: { label: "Discarded", className: "bg-cream-deep text-cocoa-soft line-through" },
};

function StatusBadge({ status }: { status: ListingStatus }) {
  const s = STATUS[status];
  return <span className={cn("inline-block rounded-full px-3 py-1 text-xs font-bold", s.className)}>{s.label}</span>;
}

export default async function ListingsPage() {
  await connection();
  const loaded = await load();
  const cards = loaded && "cards" in loaded ? loaded.cards : [];
  const passing = cards.filter((c) => c.evaluation.status === "passes").length;
  const total = loaded ? ("cards" in loaded ? loaded.cards.length : loaded.unchecked.length) : 0;

  return (
    <FlatsPage
      current="/listings"
      title="Flats you've found"
      intro={
        total === 0
          ? "Nothing added yet. Anyone can add one."
          : `${total} so far · ${passing} meet${passing === 1 ? "s" : ""} everyone's must-haves · ${total - passing} ruled out`
      }
    >
      {loaded === null ? (
        <Notice tone="error">We couldn&apos;t load the flats just now. Please refresh in a moment.</Notice>
      ) : total === 0 ? (
        <Card className="py-10 text-center">
          <p className="text-4xl" aria-hidden>
            🏡
          </p>
          <p className="mt-3 font-display text-xl font-semibold">No flats yet</p>
          <p className="mt-1 text-cocoa-soft">When one of you finds a place, add it here.</p>
        </Card>
      ) : "unchecked" in loaded ? (
        <Notice>We&apos;ll check these flats once all three of you have shared your preferences.</Notice>
      ) : (
        <ul className="flex flex-col gap-4">
          {cards.map((card) => (
            <li key={card.listing.id} className="flex flex-col gap-2">
              <StatusBadge status={card.listing.status} />
              <FlatCard card={card} />
            </li>
          ))}
        </ul>
      )}
    </FlatsPage>
  );
}
