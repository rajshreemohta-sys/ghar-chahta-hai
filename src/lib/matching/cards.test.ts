import { describe, expect, it } from "vitest";
import { FEATURE_IDS, type FeatureId } from "@/config/options";
import type { Listing } from "@/lib/listings/schema";
import type { Preferences } from "@/lib/preferences/schema";
import { buildCard, reviewOrder } from "./cards";
import type { GroupPreferences } from "./evaluate";

const noFeatures = Object.fromEntries(FEATURE_IDS.map((f) => [f, false])) as Record<FeatureId, boolean>;
const prefs = (p: Partial<Preferences> = {}): Preferences => ({ maxRent: 20000, excludedAreas: [], anchors: [], minBathrooms: 1, features: {}, ...p });
const group: GroupPreferences = {
  riya: prefs({ features: { balcony: { level: "nice_to_have", weight: "high" } } }),
  meera: prefs({ features: { lift: { level: "must_have" } } }),
  kavita: prefs(),
};
const flat = (id: string, createdAt: string, features: Partial<Record<FeatureId, boolean>>): Listing => ({
  id, createdAt, status: "queue", addedBy: "riya", nickname: id, url: "", rent: 30000, area: "Baner",
  floor: 2, bedrooms: 3, bathrooms: 2, features: { ...noFeatures, ...features }, commutes: [], notes: "",
});

describe("review cards", () => {
  it("builds a verdict for every flat and a breakdown only for ones that pass", () => {
    const passing = buildCard(flat("a", "2026-09-01", { lift: true }), group);
    const out = buildCard(flat("b", "2026-09-01", {}), group);
    expect(passing.evaluation.status).toBe("passes");
    expect(passing.breakdown).not.toBeNull();
    expect(out.evaluation.status).toBe("eliminated");
    expect(out.breakdown).toBeNull();
  });

  it("orders passing flats by score, then ruled-out ones, oldest first within ties", () => {
    const cards = [
      flat("out-new", "2026-09-05", {}),
      flat("pass-0", "2026-09-04", { lift: true }),
      flat("out-old", "2026-09-01", {}),
      flat("pass-100", "2026-09-03", { lift: true, balcony: true }),
      flat("pass-0-older", "2026-09-02", { lift: true }),
    ].map((l) => buildCard(l, group));
    expect(reviewOrder(cards).map((c) => c.listing.id)).toEqual(["pass-100", "pass-0-older", "pass-0", "out-old", "out-new"]);
  });
});
