import { Card, PersonChip } from "@/components/ui";
import { FEATURES, featureLabel } from "@/config/options";
import type { GroupNeeds as Needs, ConflictReport } from "@/lib/conflicts/analyze";
import { formatRupees } from "@/lib/format";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line py-4 first:border-t-0 first:pt-0 last:pb-0">
      <p className="text-sm font-bold uppercase tracking-wider text-cocoa-soft">{label}</p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

/** The group's combined non-negotiables: what any flat will be checked against. */
export function GroupNeeds({ needs, workableAreas }: { needs: Needs; workableAreas: ConflictReport["workableAreas"] }) {
  const emoji = (id: string) => FEATURES.find((f) => f.id === id)?.emoji;
  return (
    <section aria-labelledby="group-needs">
      <h2 id="group-needs" className="font-display text-2xl font-semibold">
        What every flat needs
      </h2>
      <p className="mt-1 text-cocoa-soft">When you start adding flats, each one will be checked against this.</p>
      <Card className="mt-4">
        <Row label="Must have">
          {needs.mustHaves.length ? (
            <ul className="flex flex-col gap-2">
              {needs.mustHaves.map((m) => (
                <li key={m.feature} className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">
                    <span aria-hidden>{emoji(m.feature)}</span> {featureLabel(m.feature)}
                  </span>
                  <span className="text-cocoa-soft">for</span>
                  {m.people.map((id) => (
                    <PersonChip key={id} id={id} />
                  ))}
                </li>
              ))}
            </ul>
          ) : (
            <p>No dealbreakers. Nice and flexible!</p>
          )}
        </Row>
        <Row label="Bathrooms">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-bold">At least {needs.minBathrooms.count}</span>
            {needs.minBathrooms.count > 1 && (
              <>
                <span className="text-cocoa-soft">for</span>
                {needs.minBathrooms.people.map((id) => (
                  <PersonChip key={id} id={id} />
                ))}
              </>
            )}
          </p>
        </Row>
        <Row label="Areas that work for everyone">
          {workableAreas.length ? (
            <ul className="flex flex-wrap gap-2">
              {workableAreas.map((area) => (
                <li key={area} className="rounded-full bg-sage-soft px-3 py-1 text-sm font-bold text-sage-deep">
                  {area}
                </li>
              ))}
            </ul>
          ) : (
            <p className="font-bold text-terracotta-deep">None yet. See the clash above.</p>
          )}
        </Row>
        {needs.excludedAreas.length > 0 && (
          <Row label="Ruled out">
            <ul className="flex flex-col gap-2">
              {needs.excludedAreas.map((e) => (
                <li key={e.area} className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{e.area}</span>
                  {e.people.map((id) => (
                    <PersonChip key={id} id={id} />
                  ))}
                </li>
              ))}
            </ul>
          </Row>
        )}
        <Row label="Rent, all three combined">
          <p className="font-bold">Up to {formatRupees(needs.combinedBudget)} a month</p>
        </Row>
      </Card>
    </section>
  );
}
