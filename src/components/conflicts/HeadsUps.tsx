import { Notice } from "@/components/ui";
import type { HeadsUp } from "@/lib/conflicts/analyze";
import { listWords, nameOf } from "@/lib/conflicts/describe";
import { formatRupees } from "@/lib/format";

function text(h: HeadsUp) {
  switch (h.kind) {
    case "budget_spread":
      return (
        <>
          If you split rent equally, {nameOf(h.lowest.person)}&apos;s {formatRupees(h.lowest.amount)} sets the limit: the
          flat can cost up to <strong>{formatRupees(h.equalSplitMax)}</strong>, not your combined{" "}
          {formatRupees(h.combined)}. Splitting by room size, or another way you all agree on, would open up more flats.
        </>
      );
    case "few_areas":
      return (
        <>
          Only <strong>{listWords(h.areas)}</strong> {h.areas.length === 1 ? "works" : "work"} for everyone. That&apos;s
          okay, but flats may take a little longer to find.
        </>
      );
    case "anchor_without_area":
      return (
        <>
          We don&apos;t know which area {nameOf(h.anchor.person)}&apos;s “{h.anchor.label}” is in, so it isn&apos;t part of
          this check. {nameOf(h.anchor.person)} can add it in her form.
        </>
      );
    case "many_must_haves":
      return (
        <>
          Together you have <strong>{h.count} dealbreakers</strong>. A flat has to tick every one of them, so fewer will
          qualify.
        </>
      );
  }
}

export function HeadsUps({ items }: { items: HeadsUp[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="heads-ups">
      <h2 id="heads-ups" className="font-display text-2xl font-semibold">
        Good to know
      </h2>
      <p className="mt-1 text-cocoa-soft">Not clashes, just things worth talking about.</p>
      <div className="mt-4 flex flex-col gap-3">
        {items.map((h, i) => (
          <Notice key={i} tone="info" className="[&_strong]:font-bold">
            {text(h)}
          </Notice>
        ))}
      </div>
    </section>
  );
}
