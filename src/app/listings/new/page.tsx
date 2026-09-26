import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AddFlatFlow } from "@/components/listings/AddFlatFlow";
import { WaitingForEveryone } from "@/components/shared/WaitingForEveryone";
import { Notice } from "@/components/ui";
import { getListingAnchors, type AnchorsResult } from "@/lib/server/listings";

export const metadata: Metadata = { title: "Add a flat · ghar chahta hai" };

async function load(): Promise<AnchorsResult | null> {
  try {
    return await getListingAnchors();
  } catch {
    return null;
  }
}

export default async function NewListingPage() {
  await connection(); // always read the latest places
  const context = await load();

  return (
    <main className="mx-auto max-w-xl px-4 pt-8 sm:px-6 sm:pt-12">
      <header className="mb-6">
        <Link href="/listings" className="text-sm font-bold text-cocoa-soft hover:text-cocoa">
          ← All flats
        </Link>
        <h1 className="mt-3 font-display text-3xl font-semibold">Add a flat</h1>
        <p className="mt-2 leading-relaxed text-cocoa-soft">
          Found one? Paste the link or a screenshot and we&apos;ll fill in the details, then check it against what all three of you need.
        </p>
      </header>

      {context === null ? (
        <Notice tone="error">We couldn&apos;t open the form just now. Please refresh in a moment.</Notice>
      ) : !context.complete ? (
        <WaitingForEveryone waitingFor={context.waitingFor}>
          You can add flats once all three of you have shared your preferences, so each flat can be checked against everyone&apos;s needs.
        </WaitingForEveryone>
      ) : (
        <AddFlatFlow anchors={context.anchors} mustHaves={context.mustHaves} minBathrooms={context.minBathrooms} />
      )}
    </main>
  );
}
