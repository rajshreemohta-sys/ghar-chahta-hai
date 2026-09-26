import type { Metadata } from "next";
import { connection } from "next/server";
import { FlatsPage } from "@/components/flats/FlatsPage";
import { ReviewDeck } from "@/components/flats/ReviewDeck";
import { WaitingForEveryone } from "@/components/shared/WaitingForEveryone";
import { Notice } from "@/components/ui";
import { getCards, type CardsResult } from "@/lib/server/cards";

export const metadata: Metadata = { title: "Review flats · ghar chahta hai" };

async function load(): Promise<[CardsResult, CardsResult] | null> {
  try {
    return await Promise.all([getCards("queue"), getCards("discarded")]);
  } catch {
    return null;
  }
}

export default async function ReviewPage() {
  await connection();
  const result = await load();

  return (
    <FlatsPage
      current="/review"
      wide
      title="Review flats together"
      intro="Up to three at a time, so you can compare the tradeoffs side by side. Shortlist the ones worth a visit; discard the rest."
    >
      {result === null ? (
        <Notice tone="error">We couldn&apos;t load the flats just now. Please refresh in a moment.</Notice>
      ) : !result[0].complete ? (
        <WaitingForEveryone waitingFor={result[0].waitingFor}>
          Flats can be reviewed once all three of you have shared your preferences.
        </WaitingForEveryone>
      ) : (
        <ReviewDeck queue={result[0].cards} discarded={result[1].complete ? result[1].cards : []} />
      )}
    </FlatsPage>
  );
}
