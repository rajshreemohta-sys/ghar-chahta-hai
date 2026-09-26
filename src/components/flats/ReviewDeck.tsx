"use client";

import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink, Card, Notice, Spinner } from "@/components/ui";
import { cn } from "@/lib/cn";
import { nameOf } from "@/lib/conflicts/describe";
import { setFlatStatus } from "@/lib/listings/api";
import { listingName, type ListingStatus } from "@/lib/listings/schema";
import { reviewOrder, type FlatCardData } from "@/lib/matching/cards";
import { FlatCard } from "./FlatCard";

/** How many flats are compared side by side. */
const VISIBLE = 3;
const UNDO_SECONDS = 6;

interface Toast {
  card: FlatCardData;
  to: Exclude<ListingStatus, "queue">;
}

/** Everyone who a ruled-out flat fails, e.g. "Meera" or "Riya and Kavita". */
function whoItFails(card: FlatCardData): string {
  if (card.evaluation.status !== "eliminated") return "";
  const names = [...new Set(card.evaluation.failures.map((f) => nameOf(f.person)))];
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export function ReviewDeck({ queue: initialQueue, discarded: initialDiscarded }: { queue: FlatCardData[]; discarded: FlatCardData[] }) {
  const [queue, setQueue] = useState(initialQueue);
  const [discarded, setDiscarded] = useState(initialDiscarded);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);

  const visible = queue.slice(0, VISIBLE);

  // Hide the undo toast after a few seconds.
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), UNDO_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function move(card: FlatCardData, to: Toast["to"]) {
    if (busyId) return;
    // A ruled-out flat can still be shortlisted, but only on purpose.
    if (to === "shortlisted" && card.evaluation.status === "eliminated" && confirmId !== card.listing.id) {
      setConfirmId(card.listing.id);
      return;
    }
    setBusyId(card.listing.id);
    setError(null);
    const result = await setFlatStatus(card.listing.id, to);
    setBusyId(null);
    setConfirmId(null);
    if (!result.ok) return setError(result.error);

    setQueue((q) => q.filter((c) => c.listing.id !== card.listing.id));
    if (to === "discarded") setDiscarded((d) => [card, ...d]);
    setToast({ card, to });
  }

  /** Sends a flat back into the queue (undo, or "bring back" from discarded). */
  async function restore(card: FlatCardData) {
    if (busyId) return;
    setBusyId(card.listing.id);
    setError(null);
    const result = await setFlatStatus(card.listing.id, "queue");
    setBusyId(null);
    if (!result.ok) return setError(result.error);
    setDiscarded((d) => d.filter((c) => c.listing.id !== card.listing.id));
    setQueue((q) => reviewOrder([...q.filter((c) => c.listing.id !== card.listing.id), card]));
    setToast(null);
  }

  function onScroll() {
    const el = scroller.current;
    if (!el || !el.firstElementChild) return;
    const width = (el.firstElementChild as HTMLElement).offsetWidth;
    setActive(Math.min(visible.length - 1, Math.round(el.scrollLeft / Math.max(1, width))));
  }

  function scrollToCard(i: number) {
    const card = scroller.current?.children[i] as HTMLElement | undefined;
    card?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }

  return (
    <div className="flex flex-col gap-6">
      {error && <Notice tone="error">{error}</Notice>}

      {visible.length === 0 ? (
        <Card className="py-12 text-center">
          <p className="text-4xl" aria-hidden>
            🌿
          </p>
          <p className="mt-3 font-display text-2xl font-semibold">All caught up</p>
          <p className="mt-1 text-cocoa-soft">There are no flats waiting to be reviewed.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/listings/new" color="terracotta">
              + Add a flat
            </ButtonLink>
            <ButtonLink href="/shortlist" variant="secondary">
              See the shortlist
            </ButtonLink>
          </div>
        </Card>
      ) : (
        <section aria-label="Flats to review">
          <p className="mb-3 text-sm text-cocoa-soft" aria-live="polite">
            {queue.length <= VISIBLE
              ? `${queue.length} flat${queue.length === 1 ? "" : "s"} to review.`
              : `Showing ${VISIBLE} of ${queue.length} waiting. The next one slides in when you decide on one.`}
          </p>

          {/* Phones: a swipeable row that snaps to each card. Desktop: three columns. */}
          <div
            ref={scroller}
            onScroll={onScroll}
            className={cn(
              "-mx-4 flex items-start snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none]",
              "md:mx-0 md:grid md:items-stretch md:snap-none md:overflow-visible md:px-0",
              visible.length === 1 ? "md:grid-cols-1 md:max-w-md" : visible.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3",
            )}
          >
            {visible.map((card) => {
              const id = card.listing.id;
              const busy = busyId === id;
              const confirming = confirmId === id;
              return (
                <div key={id} className="w-[86%] shrink-0 snap-center md:w-auto">
                  <FlatCard
                    card={card}
                    actions={
                      <div className="flex flex-col gap-2">
                        {confirming && (
                          <Notice tone="warning" className="text-sm">
                            This one breaks a must-have for {whoItFails(card)}. Shortlist it anyway?
                          </Notice>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            type="button"
                            color="sage"
                            onClick={() => move(card, "shortlisted")}
                            disabled={!!busyId}
                            aria-busy={busy}
                            className="whitespace-nowrap px-3"
                          >
                            {busy ? <Spinner className="size-4" /> : confirming ? "Yes, shortlist" : "♡ Shortlist"}
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => (confirming ? setConfirmId(null) : move(card, "discarded"))}
                            disabled={!!busyId}
                            className="whitespace-nowrap px-3"
                          >
                            {confirming ? "Never mind" : "Discard"}
                          </Button>
                        </div>
                      </div>
                    }
                  />
                </div>
              );
            })}
          </div>

          {visible.length > 1 && (
            <div className="mt-3 flex justify-center gap-2 md:hidden" aria-label="Cards">
              {visible.map((card, i) => (
                <button
                  key={card.listing.id}
                  type="button"
                  onClick={() => scrollToCard(i)}
                  aria-label={`Show ${listingName(card.listing)}`}
                  aria-current={i === active}
                  className={cn("h-2 rounded-full transition-all", i === active ? "w-6 bg-cocoa" : "w-2 bg-line")}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {discarded.length > 0 && (
        <details className="rounded-card border border-line bg-white/60 p-4">
          <summary className="cursor-pointer font-bold text-cocoa-soft">Discarded ({discarded.length})</summary>
          <ul className="mt-3 flex flex-col divide-y divide-line">
            {discarded.map((card) => (
              <li key={card.listing.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <span className="font-bold">{listingName(card.listing)}</span>
                  <span className="text-sm text-cocoa-soft"> · {card.listing.area}</span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  className="px-3 py-1.5 text-sm"
                  onClick={() => restore(card)}
                  disabled={!!busyId}
                >
                  Bring back
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}

      {toast && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-4 z-10 mx-auto flex max-w-md items-center justify-between gap-3 rounded-full bg-cocoa px-5 py-3 text-cream shadow-lift"
        >
          <span className="min-w-0 truncate text-sm">
            {toast.to === "discarded" ? "Discarded" : "Shortlisted"} {listingName(toast.card.listing)}
          </span>
          <button type="button" onClick={() => restore(toast.card)} className="shrink-0 text-sm font-bold underline underline-offset-2">
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
