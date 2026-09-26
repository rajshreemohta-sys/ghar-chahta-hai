import { describe, expect, it } from "vitest";
import { FEATURE_IDS, type FeatureId } from "@/config/options";
import type { Listing } from "@/lib/listings/schema";
import type { Preferences } from "@/lib/preferences/schema";
import { compromiseBreakdown, type Breakdown } from "./compromise";
import { compromiseText, headlineText, niceToHaveSummary, workingText } from "./describe";
import { evaluateListing, type GroupPreferences } from "./evaluate";

const noFeatures = Object.fromEntries(FEATURE_IDS.map((f) => [f, false])) as Record<FeatureId, boolean>;
const has = (...features: FeatureId[]) => ({ ...noFeatures, ...Object.fromEntries(features.map((f) => [f, true])) });
const prefs = (p: Partial<Preferences> = {}): Preferences => ({
  maxRent: 20000,
  excludedAreas: [],
  anchors: [],
  minBathrooms: 1,
  features: {},
  ...p,
});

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

const flat = (over: Partial<Listing> = {}): Listing => ({
  id: "t",
  createdAt: "2026-09-26T00:00:00Z",
  status: "queue",
  addedBy: "kavita",
  nickname: "",
  url: "",
  rent: 43500,
  area: "Kalyani Nagar",
  floor: 3,
  bedrooms: 3,
  bathrooms: 3,
  features: has("lift", "parking", "attached_bathrooms", "furnished", "balcony", "power_backup"),
  commutes: [
    { person: "riya", anchorLabel: "Gym and family in Viman Nagar", minutes: 12 },
    { person: "kavita", anchorLabel: "Office in Hinjewadi", minutes: 28 },
  ],
  notes: "",
  ...over,
});

function breakdownOf(listing: Listing, group = demo): Breakdown {
  const e = evaluateListing(listing, group);
  if (e.status !== "passes") throw new Error("expected the flat to pass");
  return compromiseBreakdown(listing, group, e);
}

const lines = (b: Breakdown, person: string) => {
  const p = b.people.find((x) => x.person === person)!;
  return { working: p.working.map(workingText), compromises: p.compromises.map(compromiseText), summary: niceToHaveSummary(p) };
};

describe("compromise breakdown", () => {
  it("spells out what's working and who's compromising, per person", () => {
    const b = breakdownOf(flat());
    expect(lines(b, "riya")).toEqual({
      working: [
        "Has her must-have: attached bathroom for each bedroom",
        "12 min to Gym and family in Viman Nagar (her limit is 20)",
        "₹14,500 each, within her ₹18,000",
        "Balcony, which she'd like quite a bit",
      ],
      compromises: ["Not near the metro, which she'd like a little"],
      summary: "Gets 1 of her 2 nice-to-haves",
    });
    expect(lines(b, "meera")).toEqual({
      working: ["Has her must-have: lift", "Furnished, which she'd like a lot"],
      compromises: ["₹14,500 each, close to her ₹15,000 limit", "Not in a gated society, which she'd like quite a bit"],
      summary: "Gets 1 of her 2 nice-to-haves",
    });
    expect(lines(b, "kavita")).toEqual({
      working: ["Has her must-have: parking", "₹14,500 each, within her ₹17,000", "Power backup, which she'd like a lot"],
      compromises: ["28 min to Office in Hinjewadi, close to her 30-minute limit", "Not pet-friendly, which she'd like a little"],
      summary: "Gets 1 of her 2 nice-to-haves",
    });
  });

  it("names who is compromising the most", () => {
    // Riya misses 1 point; Meera misses 2 + a budget stretch = 3; Kavita misses 1 + a commute stretch = 2
    const b = breakdownOf(flat());
    expect(b.people.map((p) => p.compromiseWeight)).toEqual([1, 3, 2]);
    expect(headlineText(b.headline)).toBe("Meera is compromising the most here.");
  });

  it("says when nobody is compromising", () => {
    const b = breakdownOf(
      flat({
        rent: 30000,
        features: has(...FEATURE_IDS),
        commutes: [
          { person: "riya", anchorLabel: "Gym and family in Viman Nagar", minutes: 10 },
          { person: "kavita", anchorLabel: "Office in Hinjewadi", minutes: 15 },
        ],
      }),
    );
    expect(headlineText(b.headline)).toBe("Nobody's compromising on this one. 🎉");
    expect(b.people.every((p) => p.compromises.length === 0)).toBe(true);
    expect(lines(b, "riya").summary).toBe("Gets all 2 of her nice-to-haves");
  });

  it("says when only one person is compromising", () => {
    const b = breakdownOf(
      flat({
        rent: 30000,
        features: { ...has(...FEATURE_IDS), gated_society: false },
        commutes: [
          { person: "riya", anchorLabel: "Gym and family in Viman Nagar", minutes: 10 },
          { person: "kavita", anchorLabel: "Office in Hinjewadi", minutes: 15 },
        ],
      }),
    );
    expect(headlineText(b.headline)).toBe("Only Meera is compromising here.");
  });

  it("says when two people are giving equally", () => {
    const b = breakdownOf(
      flat({
        rent: 30000,
        features: { ...has(...FEATURE_IDS), near_metro: false, pet_friendly: false },
        commutes: [
          { person: "riya", anchorLabel: "Gym and family in Viman Nagar", minutes: 10 },
          { person: "kavita", anchorLabel: "Office in Hinjewadi", minutes: 15 },
        ],
      }),
    );
    expect(headlineText(b.headline)).toBe("Riya and Kavita are both giving a little.");
  });

  it("says when everyone is giving equally", () => {
    // Riya misses metro (1), Kavita misses pets (1), Meera's ₹15,000 share is right at her limit (1).
    const b = breakdownOf(
      flat({
        rent: 45000,
        features: { ...has(...FEATURE_IDS), near_metro: false, pet_friendly: false },
        commutes: [
          { person: "riya", anchorLabel: "Gym and family in Viman Nagar", minutes: 10 },
          { person: "kavita", anchorLabel: "Office in Hinjewadi", minutes: 15 },
        ],
      }),
    );
    expect(b.people.map((p) => p.compromiseWeight)).toEqual([1, 1, 1]);
    expect(headlineText(b.headline)).toBe("Everyone's giving a little.");
  });

  it("doesn't call a share comfortably under her max a stretch", () => {
    // ₹14,000 is 93% of Meera's ₹15,000: under the 95% line.
    const b = breakdownOf(flat({ rent: 42000 }));
    expect(lines(b, "meera").working).toContain("₹14,000 each, within her ₹15,000");
  });

  it("marks a commute right at the limit and a share right at the limit", () => {
    const b = breakdownOf(
      flat({
        rent: 45000,
        commutes: [
          { person: "riya", anchorLabel: "Gym and family in Viman Nagar", minutes: 20 },
          { person: "kavita", anchorLabel: "Office in Hinjewadi", minutes: 10 },
        ],
      }),
    );
    expect(lines(b, "riya").compromises).toContain("20 min to Gym and family in Viman Nagar, right at her limit");
    expect(lines(b, "meera").compromises).toContain("₹15,000 each, right at her limit");
  });

  it("orders nice-to-haves by how much they matter to her", () => {
    const b = breakdownOf(flat({ features: has("lift", "parking", "attached_bathrooms") }));
    expect(lines(b, "meera").compromises.slice(-2)).toEqual([
      "Not furnished, which she'd like a lot",
      "Not in a gated society, which she'd like quite a bit",
    ]);
  });

  it("keeps acronyms like AC in capitals", () => {
    const g = { ...demo, meera: { ...demo.meera, features: { ...demo.meera.features, ac: { level: "must_have" as const } } } };
    const b = breakdownOf(flat({ features: has("lift", "parking", "attached_bathrooms", "ac") }), g);
    expect(lines(b, "meera").working[0]).toBe("Has her must-haves: lift, AC");
  });

  it("works for someone with no places or nice-to-haves", () => {
    const g = { ...demo, meera: prefs({ maxRent: 20000 }) };
    const b = breakdownOf(flat(), g);
    expect(lines(b, "meera")).toEqual({ working: ["₹14,500 each, within her ₹20,000"], compromises: [], summary: null });
  });
});
