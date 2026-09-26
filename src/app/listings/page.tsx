import type { Metadata } from "next";
import { connection } from "next/server";
import { ButtonLink, Card, Notice, PersonChip } from "@/components/ui";
import { featureLabel, FEATURE_IDS } from "@/config/options";
import { floorLabel, listingName, type Listing } from "@/lib/listings/schema";
import { formatRupees } from "@/lib/format";
import { listListings } from "@/lib/server/listings";

export const metadata: Metadata = { title: "Flats · ghar chahta hai" };

async function load(): Promise<Listing[] | null> {
  try {
    return await listListings();
  } catch {
    return null;
  }
}

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** Every flat added so far. Just the facts for now; checking and comparing come next. */
export default async function ListingsPage() {
  await connection();
  const listings = await load();

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Flats you&apos;ve found</h1>
          <p className="mt-1 text-cocoa-soft">
            {listings?.length ? `${listings.length} so far.` : "Nothing added yet."} Anyone can add one.
          </p>
        </div>
        <ButtonLink href="/listings/new" color="terracotta">
          + Add a flat
        </ButtonLink>
      </header>

      {listings === null ? (
        <Notice tone="error">We couldn&apos;t load the flats just now. Please refresh in a moment.</Notice>
      ) : listings.length === 0 ? (
        <Card className="py-10 text-center">
          <p className="text-4xl" aria-hidden>
            🏡
          </p>
          <p className="mt-3 font-display text-xl font-semibold">No flats yet</p>
          <p className="mt-1 text-cocoa-soft">When one of you finds a place, add it here.</p>
        </Card>
      ) : (
        <ul className="flex flex-col gap-4">
          {listings.map((l) => {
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
