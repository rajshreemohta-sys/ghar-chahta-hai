import type { ReactNode } from "react";
import { PersonChip } from "@/components/ui";
import type { Conflict, GroupNeeds } from "@/lib/conflicts/analyze";
import { listWords, nameOf, placeName } from "@/lib/conflicts/describe";

function Shell({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <article className="rounded-card border border-terracotta/25 bg-white p-5 shadow-soft">
      <h3 className="font-display text-xl font-semibold leading-snug">{title}</h3>
      <div className="mt-3 leading-relaxed text-cocoa-soft [&_strong]:text-cocoa">{children}</div>
    </article>
  );
}

/** One thing that can't all be true at once, explained without blame. */
export function ConflictCard({ conflict, needs }: { conflict: Conflict; needs: GroupNeeds }) {
  switch (conflict.kind) {
    case "commutes_too_far_apart": {
      const { a, b, minutesApart } = conflict;
      const samePerson = a.person === b.person;
      return (
        <Shell
          title={
            samePerson
              ? `${nameOf(a.person)}'s two places are too far apart`
              : `${nameOf(a.person)}'s and ${nameOf(b.person)}'s commutes pull in opposite directions`
          }
        >
          <ul className="flex flex-col gap-2 leading-loose">
            {[a, b].map((anchor) => (
              <li key={`${anchor.person}-${anchor.label}`}>
                <PersonChip id={anchor.person} /> needs to be within <strong>{anchor.maxMinutes} min</strong> of{" "}
                <strong>{placeName(anchor)}</strong>
              </li>
            ))}
          </ul>
          <p className="mt-3">
            These are about <strong>{minutesApart} min</strong> apart, so no area is close enough to both.
          </p>
        </Shell>
      );
    }

    case "nearby_areas_ruled_out": {
      const { anchor, nearby } = conflict;
      return (
        <Shell title={`The areas near ${nameOf(anchor.person)}'s ${anchor.label} are all ruled out`}>
          <p>
            Only {listWords(nearby.map((n) => n.area))} {nearby.length === 1 ? "is" : "are"} within{" "}
            <strong>{anchor.maxMinutes} min</strong> of <strong>{placeName(anchor)}</strong>, and{" "}
            {nearby.length === 1 ? "it's" : "each one is"} on someone&apos;s “no” list:
          </p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {nearby.map((n) => (
              <li key={n.area} className="flex flex-wrap items-center gap-2">
                <strong>{n.area}</strong> · ruled out by
                {n.excludedBy.map((id) => (
                  <PersonChip key={id} id={id} />
                ))}
              </li>
            ))}
          </ul>
        </Shell>
      );
    }

    case "commute_too_tight": {
      const { anchor, quickest } = conflict;
      return (
        <Shell title={`${nameOf(anchor.person)}'s ${anchor.maxMinutes}-minute limit is very tight`}>
          <p>
            Getting to <strong>{placeName(anchor)}</strong> takes at least about <strong>{quickest} min</strong> from
            anywhere on our list, even nearby. Our times are rough, so it might still work, but it&apos;s worth checking.
          </p>
        </Shell>
      );
    }

    case "all_areas_excluded":
      return (
        <Shell title="Between the three of you, every area is ruled out">
          <p>Each area on the list is on at least one person&apos;s “no” list:</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {needs.excludedAreas.map((e) => (
              <li key={e.area} className="flex flex-wrap items-center gap-2">
                <strong>{e.area}</strong> ·
                {e.people.map((id) => (
                  <PersonChip key={id} id={id} />
                ))}
              </li>
            ))}
          </ul>
        </Shell>
      );

    case "no_area_fits_everyone":
      return (
        <Shell title="No single area works for everyone at once">
          <p>
            Each commute and “no” list works on its own, but together they don&apos;t leave any area that suits all three of you.
          </p>
        </Shell>
      );
  }
}
