import type { ReactNode } from "react";
import { FEATURES, weightLabel } from "@/config/options";
import { formatRupees } from "@/lib/format";
import type { Preferences } from "@/lib/preferences/schema";

export type SummarySection = "budget" | "areas" | "anchors" | "flat";

interface Props {
  preferences: Preferences;
  /** When given, each section shows an "Edit" link. */
  onEdit?: (section: SummarySection) => void;
}

function Section({ title, onEdit, children }: { title: string; onEdit?: () => void; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold uppercase tracking-wider text-cocoa-soft">{title}</h3>
        {onEdit && (
          <button type="button" onClick={onEdit} className="rounded-full px-3 py-1 text-sm font-bold underline-offset-2 hover:underline">
            Edit
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

/** Her own answers, in plain language. Only ever rendered for the person herself. */
export function PreferenceSummary({ preferences: p, onEdit }: Props) {
  const must = FEATURES.filter((f) => p.features[f.id]?.level === "must_have");
  const nice = FEATURES.flatMap((f) => {
    const c = p.features[f.id];
    return c?.level === "nice_to_have" ? [{ ...f, weight: c.weight }] : [];
  });

  return (
    <div className="flex flex-col gap-3">
      <Section title="Budget" onEdit={onEdit && (() => onEdit("budget"))}>
        <p className="text-lg font-bold">Up to {formatRupees(p.maxRent)} a month</p>
      </Section>

      <Section title="Areas you won't consider" onEdit={onEdit && (() => onEdit("areas"))}>
        <p>{p.excludedAreas.length ? p.excludedAreas.join(", ") : "None, open to all areas"}</p>
      </Section>

      <Section title="Places to be near" onEdit={onEdit && (() => onEdit("anchors"))}>
        {p.anchors.length ? (
          <ul className="flex flex-col gap-1">
            {p.anchors.map((a, i) => (
              <li key={i}>
                📍 {a.label}
                {a.area && !a.label.toLowerCase().includes(a.area.toLowerCase()) && (
                  <span className="text-cocoa-soft"> ({a.area})</span>
                )}
                , <span className="font-bold">{a.maxMinutes} min</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>None added</p>
        )}
      </Section>

      <Section title="The flat" onEdit={onEdit && (() => onEdit("flat"))}>
        <p>
          At least <span className="font-bold">{p.minBathrooms}</span> bathroom{p.minBathrooms === 1 ? "" : "s"}
        </p>
        <p className="mt-3 text-sm font-bold">Must have</p>
        <p>{must.length ? must.map((f) => f.label).join(", ") : "Nothing, no dealbreakers"}</p>
        <p className="mt-3 text-sm font-bold">Nice to have</p>
        {nice.length ? (
          <ul>
            {nice.map((f) => (
              <li key={f.id}>
                {f.label} <span className="text-cocoa-soft">· {weightLabel(f.weight).toLowerCase()}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p>Nothing marked</p>
        )}
      </Section>
    </div>
  );
}
