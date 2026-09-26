"use client";

import { useState } from "react";
import { Button, ButtonLink, Card, Notice, Spinner } from "@/components/ui";
import { setFlatStatus } from "@/lib/listings/api";
import type { FlatCardData } from "@/lib/matching/cards";
import { FlatCard } from "./FlatCard";

/** Every shortlisted flat, side by side, each with a way back to review. */
export function ShortlistView({ cards: initial }: { cards: FlatCardData[] }) {
  const [cards, setCards] = useState(initial);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function backToReview(card: FlatCardData) {
    if (busyId) return;
    setBusyId(card.listing.id);
    setError(null);
    const result = await setFlatStatus(card.listing.id, "queue");
    setBusyId(null);
    if (!result.ok) return setError(result.error);
    setCards((c) => c.filter((x) => x.listing.id !== card.listing.id));
  }

  if (cards.length === 0) {
    return (
      <Card className="py-12 text-center">
        <p className="text-4xl" aria-hidden>
          ♡
        </p>
        <p className="mt-3 font-display text-2xl font-semibold">Nothing shortlisted yet</p>
        <p className="mt-1 text-cocoa-soft">Flats you shortlist on the review page will be saved here.</p>
        <div className="mt-6 flex justify-center">
          <ButtonLink href="/review" color="sage">
            Go to review
          </ButtonLink>
        </div>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {error && <Notice tone="error">{error}</Notice>}
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <li key={card.listing.id}>
            <FlatCard
              card={card}
              actions={
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  onClick={() => backToReview(card)}
                  disabled={!!busyId}
                  aria-busy={busyId === card.listing.id}
                >
                  {busyId === card.listing.id ? <Spinner className="size-4" /> : "Move back to review"}
                </Button>
              }
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
