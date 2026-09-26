import type { Metadata } from "next";
import { connection } from "next/server";
import { CompromiseBreakdown } from "@/components/listings/CompromiseBreakdown";
import { ListingVerdict } from "@/components/listings/ListingVerdict";
import { ButtonLink, Card, Notice, PersonChip } from "@/components/ui";
import { featureLabel, FEATURE_IDS } from "@/config/options";
import { floorLabel, listingName, type Listing } from "@/lib/listings/schema";
import { formatRupees } from "@/lib/format";
import { compromiseBreakdown, type Breakdown } from "@/lib/matching/compromise";
import { evaluateListing, type Evaluation } from "@/lib/matching/evaluate";
import { listListings } from "@/lib/server/listings";
import { getGroupIfComplete } from "@/lib/server/preferences";

export const metadata: Metadata = { title: "Flats · ghar chahta hai" };

interface Checked {
  listing: Listing;
  /** null until all three have shared their preferences. */
  evaluation: Evaluation | null;
  /** Only for flats that pass the gate. */
  breakdown: Breakdown | null;
}

/** Loads flats and checks each one on the server. Only the results reach the page. */
async function load(): Promise<Checked[] | null> {
  try {
    const [listings, group] = await Promise.all([listListings(), getGroupIfComplete()]);
    const checked = listings.map((listing): Checked => {
      if (!group.complete) return { listing, evaluation: null, breakdown: null };
      const evaluation = evaluateListing(listing, group.group);
      const breakdown = evaluation.status === "passes" ? compromiseBreakdown(listing, group.group, evaluation) : null;
      return { listing, evaluation, breakdown };
    });
    // Flats that pass first (best score first), then ruled-out ones; newest first within each.
    const rank = (c: Checked) => (c.evaluation?.status === "passes" ? 0 : c.evaluation ? 1 : 2);
    const score = (c: Checked) => (c.evaluation?.status === "passes" ? (c.evaluation.score ?? 0) : 0);
    return checked.sort((a, b) => rank(a) - rank(b) || score(b) - score(a));
  } catch {
    return null;
  }
}

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** Every flat added so far, each checked against all three: ruled out (with reasons) or scored. */
export default async function ListingsPage() {
  await connection();
  const checked = await load();
  const passing = checked?.filter((c) => c.evaluation?.status === "passes").length ?? 0;
  const ruledOut = checked?.filter((c) => c.evaluation?.status === "eliminated").length ?? 0;

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Flats you&apos;ve found</h1>
          <p className="mt-1 text-cocoa-soft">
            {checked?.length
              ? `${checked.length} so far · ${passing} meet${passing === 1 ? "s" : ""} everyone's must-haves · ${ruledOut} ruled out`
              : "Nothing added yet. Anyone can add one."}
          </p>
        </div>
        <ButtonLink href="/listings/new" color="terracotta">
          + Add a flat
        </ButtonLink>
      </header>

      {checked === null ? (
        <Notice tone="error">We couldn&apos;t load the flats just now. Please refresh in a moment.</Notice>
      ) : checked.length === 0 ? (
        <Card className="py-10 text-center">
          <p className="text-4xl" aria-hidden>
            🏡
          </p>
          <p className="mt-3 font-display text-xl font-semibold">No flats yet</p>
          <p className="mt-1 text-cocoa-soft">When one of you finds a place, add it here.</p>
        </Card>
      ) : (
        <ul className="flex flex-col gap-4">
          {checked.map(({ listing: l, evaluation, breakdown }) => {
            const has = FEATURE_IDS.filter((f) => l.features[f]);
            return (
              <li key={l.id}>
                <Card className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="font-display text-xl font-semibold">{listingName(l)}</h2>
                    <p className="text-lg font-bold">{formatRupees(l.rent)}</p>
                  </div>
                  <p className="mt-1 text-cocoa-soft">
                    {l.area} · {floorLabel(l.floor)} · {l.bedrooms} bed · {l.bathrooms} bath
                  </p>
                  {evaluation ? (
                    <>
                      <ListingVerdict evaluation={evaluation} className="mt-4" />
                      {breakdown && <CompromiseBreakdown breakdown={breakdown} className="mt-3" />}
                    </>
                  ) : (
                    <p className="mt-4 rounded-2xl bg-cream-deep px-4 py-3 text-sm text-cocoa-soft">
                      We&apos;ll check this flat once all three of you have shared your preferences.
                    </p>
                  )}
                  {has.length > 0 && (
                    <p className="mt-3 text-sm">
                      <span className="font-bold">Has:</span> {has.map(featureLabel).join(", ")}
                    </p>
                  )}
                  {l.notes && <p className="mt-2 text-sm italic text-cocoa-soft">“{l.notes}”</p>}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-cocoa-soft">
                    <span className="flex items-center gap-2">
                      Added by <PersonChip id={l.addedBy} /> on {dateFormat.format(new Date(l.createdAt))}
                    </span>
                    {l.url && (
                      <a href={l.url} target="_blank" rel="noopener noreferrer" className="font-bold text-cocoa underline underline-offset-2">
                        View listing ↗
                      </a>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex justify-center">
        <ButtonLink href="/" variant="ghost">
          ← Home
        </ButtonLink>
      </div>
    </main>
  );
}
