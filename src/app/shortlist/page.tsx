import type { Metadata } from "next";
import { connection } from "next/server";
import { FlatsPage } from "@/components/flats/FlatsPage";
import { ShortlistView } from "@/components/flats/ShortlistView";
import { WaitingForEveryone } from "@/components/shared/WaitingForEveryone";
import { Notice } from "@/components/ui";
import { getCards, type CardsResult } from "@/lib/server/cards";

export const metadata: Metadata = { title: "Shortlist · ghar chahta hai" };

async function load(): Promise<CardsResult | null> {
  try {
    return await getCards("shortlisted");
  } catch {
    return null;
  }
}

export default async function ShortlistPage() {
  await connection();
  const result = await load();

  return (
    <FlatsPage
      current="/shortlist"
      wide
      title="Your shortlist"
      intro="Every flat you've saved, with its tradeoffs. The choice is yours to make together."
    >
      {result === null ? (
        <Notice tone="error">We couldn&apos;t load the shortlist just now. Please refresh in a moment.</Notice>
      ) : !result.complete ? (
        <WaitingForEveryone waitingFor={result.waitingFor}>
          The shortlist appears once all three of you have shared your preferences.
        </WaitingForEveryone>
      ) : (
        <ShortlistView cards={result.cards} />
      )}
    </FlatsPage>
  );
}
