import type { ReactNode } from "react";
import { CompromiseBreakdown } from "@/components/listings/CompromiseBreakdown";
import { ListingVerdict } from "@/components/listings/ListingVerdict";
import { PersonChip } from "@/components/ui";
import { featureLabel, FEATURE_IDS } from "@/config/options";
import { cn } from "@/lib/cn";
import { formatRupees } from "@/lib/format";
import { floorLabel, listingName } from "@/lib/listings/schema";
import type { FlatCardData } from "@/lib/matching/cards";
import { equalShare } from "@/lib/matching/evaluate";

/** One flat, with its verdict and compromise breakdown. Actions go in `actions`. */
export function FlatCard({ card, actions, className }: { card: FlatCardData; actions?: ReactNode; className?: string }) {
  const { listing: l, evaluation, breakdown } = card;
  const has = FEATURE_IDS.filter((f) => l.features[f]);
  const out = evaluation.status === "eliminated";

  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-card border bg-white p-5 shadow-soft",
        out ? "border-terracotta/20" : "border-sage/30",
        className,
      )}
    >
      <header>
        <h2 className="font-display text-xl font-semibold leading-snug">{listingName(l)}</h2>
        <p className="mt-1 text-lg font-bold">
          {formatRupees(l.rent)}
          <span className="text-sm font-normal text-cocoa-soft"> · {formatRupees(equalShare(l.rent))} each</span>
        </p>
        <p className="text-sm text-cocoa-soft">
          {l.area} · {floorLabel(l.floor)} · {l.bedrooms} bed · {l.bathrooms} bath
        </p>
      </header>

      <ListingVerdict evaluation={evaluation} className="mt-4" />
      {breakdown && <CompromiseBreakdown breakdown={breakdown} className="mt-3" />}

      {has.length > 0 && (
        <p className="mt-4 text-sm">
          <span className="font-bold">Has:</span> {has.map(featureLabel).join(", ")}
        </p>
      )}
      {l.notes && <p className="mt-2 text-sm italic text-cocoa-soft">“{l.notes}”</p>}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-cocoa-soft">
        <span className="flex items-center gap-2">
          Added by <PersonChip id={l.addedBy} />
        </span>
        {l.url && (
          <a href={l.url} target="_blank" rel="noopener noreferrer" className="font-bold text-cocoa underline underline-offset-2">
            View listing ↗
          </a>
        )}
      </div>

      {actions && <div className="mt-auto pt-5">{actions}</div>}
    </article>
  );
}
