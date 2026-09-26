import { describe, expect, it } from "vitest";
import { PUNE_AREAS } from "@/config/options";
import type { Preferences } from "@/lib/preferences/schema";
import { analyzeConflicts, type GroupPreferences } from "./analyze";

const base: Preferences = {
  maxRent: 15000,
  excludedAreas: [],
  anchors: [],
  minBathrooms: 1,
  features: { lift: { level: "dont_care" } },
};
const prefs = (p: Partial<Preferences> = {}): Preferences => ({ ...base, ...p });
const group = (g: Partial<GroupPreferences> = {}): GroupPreferences => ({
  riya: prefs(),
  meera: prefs(),
  kavita: prefs(),
  ...g,
});

/** The demo data from the brief. */
const demo: GroupPreferences = {
  riya: prefs({
    maxRent: 18000,
    anchors: [{ label: "Gym and family in Viman Nagar", maxMinutes: 20 }],
    features: {
      attached_bathrooms: { level: "must_have" },
      balcony: { level: "nice_to_have", weight: "medium" },
      near_metro: { level: "nice_to_have", weight: "low" },
    },
  }),
  meera: prefs({
    maxRent: 15000,
    features: {
      lift: { level: "must_have" },
      furnished: { level: "nice_to_have", weight: "high" },
      gated_society: { level: "nice_to_have", weight: "medium" },
    },
  }),
  kavita: prefs({
    maxRent: 17000,
    anchors: [{ label: "Office in Hinjewadi", maxMinutes: 30 }],
    features: {
      parking: { level: "must_have" },
      power_backup: { level: "nice_to_have", weight: "high" },
      pet_friendly: { level: "nice_to_have", weight: "low" },
    },
  }),
};

describe("analyzeConflicts", () => {
  it("finds no conflicts when nobody has any constraints", () => {
    const r = analyzeConflicts(group());
    expect(r.conflicts).toEqual([]);
    expect(r.workableAreas).toHaveLength(PUNE_AREAS.length);
    expect(r.closestOptions).toEqual([]);
  });

  it("flags the demo clash: Viman Nagar in 20 min vs Hinjewadi in 30 min", () => {
    const r = analyzeConflicts(demo);
    expect(r.workableAreas).toEqual([]);
    expect(r.conflicts).toHaveLength(1);
    const [c] = r.conflicts;
    expect(c.kind).toBe("commutes_too_far_apart");
    if (c.kind !== "commutes_too_far_apart") return;
    expect([c.a.person, c.b.person]).toEqual(["riya", "kavita"]);
    expect(c.a.area).toBe("Viman Nagar"); // found from the label
    expect(c.b.area).toBe("Hinjewadi");
    expect(c.minutesApart).toBeGreaterThan(50);
  });

  it("offers closest options with each person's extra minutes, best first", () => {
    const r = analyzeConflicts(demo);
    expect(r.closestOptions.length).toBeGreaterThan(0);
    const totals = r.closestOptions.map((o) => o.totalOver);
    expect(totals).toEqual([...totals].sort((a, b) => a - b));
    for (const option of r.closestOptions) {
      expect(option.fits.map((f) => f.anchor.person)).toEqual(["riya", "kavita"]);
      for (const f of option.fits) expect(f.over).toBe(Math.max(0, f.minutes - f.anchor.maxMinutes));
    }
  });

  it("gives the demo group's shared needs and a budget heads-up", () => {
    const r = analyzeConflicts(demo);
    expect(r.groupNeeds.mustHaves).toEqual([
      { feature: "lift", people: ["meera"] },
      { feature: "parking", people: ["kavita"] },
      { feature: "attached_bathrooms", people: ["riya"] },
    ]);
    expect(r.groupNeeds.combinedBudget).toBe(50000);
    expect(r.headsUps).toContainEqual({
      kind: "budget_spread",
      lowest: { person: "meera", amount: 15000 },
      equalSplitMax: 45000,
      combined: 50000,
    });
  });

  it("uses the chosen area over the label", () => {
    const r = analyzeConflicts(
      group({
        riya: prefs({ anchors: [{ label: "Gym", maxMinutes: 20, area: "Viman Nagar" }] }),
        kavita: prefs({ anchors: [{ label: "Office", maxMinutes: 30, area: "Hinjewadi" }] }),
      }),
    );
    expect(r.conflicts.map((c) => c.kind)).toEqual(["commutes_too_far_apart"]);
  });

  it("flags when every area is ruled out between them", () => {
    const half = Math.ceil(PUNE_AREAS.length / 2);
    const r = analyzeConflicts(
      group({
        riya: prefs({ excludedAreas: PUNE_AREAS.slice(0, half) }),
        meera: prefs({ excludedAreas: PUNE_AREAS.slice(half) }),
      }),
    );
    expect(r.conflicts).toEqual([{ kind: "all_areas_excluded" }]);
    expect(r.closestOptions).toEqual([]);
  });

  it("flags when all areas near someone's place are ruled out by others, and says who", () => {
    const r = analyzeConflicts(
      group({
        kavita: prefs({ anchors: [{ label: "Office in Hinjewadi", maxMinutes: 30 }] }),
        meera: prefs({ excludedAreas: ["Hinjewadi", "Wakad"] }),
        riya: prefs({ excludedAreas: ["Balewadi"] }),
      }),
    );
    const c = r.conflicts.find((x) => x.kind === "nearby_areas_ruled_out");
    expect(c).toBeDefined();
    if (c?.kind !== "nearby_areas_ruled_out") return;
    expect(c.anchor.person).toBe("kavita");
    expect(c.nearby).toEqual(
      expect.arrayContaining([
        { area: "Hinjewadi", excludedBy: ["meera"] },
        { area: "Balewadi", excludedBy: ["riya"] },
      ]),
    );
  });

  it("flags a commute tighter than any trip", () => {
    const r = analyzeConflicts(group({ meera: prefs({ anchors: [{ label: "Clinic in Aundh", maxMinutes: 5 }] }) }));
    expect(r.conflicts[0]).toMatchObject({ kind: "commute_too_tight", anchor: { person: "meera" } });
  });

  it("skips places it can't locate, with a heads-up instead of a false alarm", () => {
    const r = analyzeConflicts(group({ riya: prefs({ anchors: [{ label: "My gym", maxMinutes: 10 }] }) }));
    expect(r.conflicts).toEqual([]);
    expect(r.headsUps).toContainEqual(expect.objectContaining({ kind: "anchor_without_area" }));
  });

  it("warns when only one or two areas work for everyone", () => {
    const r = analyzeConflicts(group({ kavita: prefs({ anchors: [{ label: "Office in Hinjewadi", maxMinutes: 20 }] }) }));
    expect(r.conflicts).toEqual([]);
    expect(r.headsUps).toContainEqual({ kind: "few_areas", areas: r.workableAreas });
    expect(r.workableAreas.length).toBeLessThanOrEqual(2);
  });

  it("counts dealbreakers across all three", () => {
    const r = analyzeConflicts(
      group({
        riya: prefs({ features: { lift: { level: "must_have" }, parking: { level: "must_have" } } }),
        meera: prefs({ features: { ac: { level: "must_have" }, balcony: { level: "must_have" } } }),
        kavita: prefs({ features: { furnished: { level: "must_have" }, lift: { level: "must_have" } } }),
      }),
    );
    expect(r.headsUps).toContainEqual({ kind: "many_must_haves", count: 5 });
    expect(r.groupNeeds.mustHaves.find((m) => m.feature === "lift")?.people).toEqual(["riya", "kavita"]);
  });
});
