import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui";
import { FlatsNav } from "./FlatsNav";

/** Shared layout for the flats, review and shortlist pages. */
export function FlatsPage({
  current,
  title,
  intro,
  wide,
  children,
}: {
  current: "/listings" | "/review" | "/shortlist";
  title: string;
  intro: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <main className={`mx-auto flex flex-col gap-6 px-4 pb-24 pt-8 sm:px-6 sm:pt-12 ${wide ? "max-w-6xl" : "max-w-2xl"}`}>
      <div className="flex items-center justify-between gap-3">
        <ButtonLink href="/" variant="ghost" className="-ml-3 px-3 py-2 text-sm">
          ← Home
        </ButtonLink>
        <ButtonLink href="/listings/new" color="terracotta" className="px-4 py-2 text-sm">
          + Add a flat
        </ButtonLink>
      </div>
      <FlatsNav current={current} />
      <header>
        <h1 className="font-display text-3xl font-semibold">{title}</h1>
        <p className="mt-1 leading-relaxed text-cocoa-soft">{intro}</p>
      </header>
      {children}
    </main>
  );
}
