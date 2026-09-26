import { describe, expect, it } from "vitest";
import { FEATURE_IDS, type FeatureId } from "@/config/options";
import type { Listing } from "@/lib/listings/schema";
import type { Preferences } from "@/lib/preferences/schema";
import { eliminatedHeadline, failureText } from "./describe";
import { equalShare, evaluateListing, type GroupPreferences } from "./evaluate";

const noFeatures = Object.fromEntries(FEATURE_IDS.map((f) => [f, false])) as Record<FeatureId, boolean>;
const has = (...features: FeatureId[]) => ({ ...noFeatures, ...Object.fromEntries(features.map((f) => [f, true])) });

const flat = (over: Partial<Listing> = {}): Listing => ({
  id: "test",
  createdAt: "2026-09-26T00:00:00Z",
  status: "queue",
  addedBy: "riya",
  nickname: "",
  url: "",
  rent: 45000,
  area: "Baner",
  floor: 2,
  bedrooms: 3,
  bathrooms: 3,
  features: noFeatures,
  commutes: [],
  notes: "",
  ...over,
});

const prefs = (p: Partial<Preferences> = {}): Preferences => ({
  maxRent: 20000,
  excludedAreas: [],
  anchors: [],
  minBathrooms: 1,
  features: {},
  ...p,
});

/** The demo group from the brief. */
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
      parking: { level: "dont_care" },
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

/** A flat that passes every demo must-have (with commutes typed in as within limits). */
const passingDemoFlat = (over: Partial<Listing> = {}) =>
  flat({
    features: has("attached_bathrooms", "lift", "parking"),
    commutes: [
      { person: "riya", anchorLabel: "Gym and family in Viman Nagar", minutes: 20 },
      { person: "kavita", anchorLabel: "Office in Hinjewadi", minutes: 30 },
    ],
    ...over,
  });

describe("the gate", () => {
  it("rules out the demo Baner flat with every reason, and gives no score", () => {
    const e = evaluateListing(
      flat({
        floor: 5,
        bathrooms: 2,
        features: has("parking", "balcony", "gated_society", "power_backup", "washing_machine"),
        commutes: [
          { person: "riya", anchorLabel: "Gym and family in Viman Nagar", minutes: 58 },
          { person: "kavita", anchorLabel: "Office in Hinjewadi", minutes: 35 },
        ],
      }),
      demo,
    );
    expect(e.status).toBe("eliminated");
    if (e.status !== "eliminated") return;
    expect("score" in e).toBe(false);
    expect(e.failures.map(failureText)).toEqual([
      "Not every bedroom has an attached bathroom, fails Riya",
      "58 min to Gym and family in Viman Nagar, fails Riya (max 20)",
      "5th floor, no lift, fails Meera",
      "35 min to Office in Hinjewadi, fails Kavita (max 30)",
    ]);
  });

  it("uses the brief's wording for the headline", () => {
    const e = evaluateListing(passingDemoFlat({ floor: 5, features: has("attached_bathrooms", "parking") }), demo);
    expect(e.status === "eliminated" && eliminatedHeadline(e.failures)).toBe("Eliminated: 5th floor, no lift, fails Meera");
  });

  it("fails on ONE broken must-have even when everything else is great", () => {
    const e = evaluateListing(
      passingDemoFlat({ features: { ...has(...FEATURE_IDS), parking: false } }),
      demo,
    );
    expect(e.status === "eliminated" && e.failures.map(failureText)).toEqual(["No parking, fails Kavita"]);
  });

  it("lets a ground-floor flat meet a lift must-have", () => {
    const e = evaluateListing(passingDemoFlat({ floor: 0, features: has("attached_bathrooms", "parking") }), demo);
    expect(e.status).toBe("passes");
  });

  it("checks each person's equal share of the rent", () => {
    expect(equalShare(45000)).toBe(15000);
    expect(evaluateListing(passingDemoFlat({ rent: 45000 }), demo).status).toBe("passes"); // exactly Meera's max
    const e = evaluateListing(passingDemoFlat({ rent: 48000 }), demo);
    expect(e.status === "eliminated" && e.failures.map(failureText)).toEqual(["₹16,000 each, over Meera's ₹15,000"]);
  });

  it("rules out an area someone excluded", () => {
    const g = { ...demo, riya: { ...demo.riya, excludedAreas: ["Baner" as const] } };
    const e = evaluateListing(passingDemoFlat(), g);
    expect(e.status === "eliminated" && e.failures.map(failureText)).toEqual(["In Baner, which Riya ruled out"]);
  });

  it("treats a commute exactly at the limit as fine", () => {
    expect(evaluateListing(passingDemoFlat(), demo).status).toBe("passes");
  });

  it("checks bathrooms", () => {
    const g = { ...demo, meera: { ...demo.meera, minBathrooms: 3 } };
    const e = evaluateListing(passingDemoFlat({ bathrooms: 2 }), g);
    expect(e.status === "eliminated" && e.failures.map(failureText)).toEqual(["2 bathrooms, fails Meera (needs 3)"]);
  });

  it("notes a place with no travel time instead of ruling the flat out", () => {
    const e = evaluateListing(passingDemoFlat({ commutes: [] }), demo);
    expect(e.status).toBe("passes");
    expect(e.unchecked).toEqual([
      { kind: "missing_commute", person: "riya", anchorLabel: "Gym and family in Viman Nagar" },
      { kind: "missing_commute", person: "kavita", anchorLabel: "Office in Hinjewadi" },
    ]);
  });

  it("ignores 'don't care' and nice-to-haves in the gate", () => {
    // Meera doesn't care about parking; nobody's nice-to-haves are met; still passes.
    expect(evaluateListing(passingDemoFlat(), demo).status).toBe("passes");
  });
});

describe("the combined score", () => {
  // Demo nice-to-haves: Riya balcony 2, metro 1 · Meera furnished 3, gated 2 · Kavita power 3, pets 1 → 12 points
  it("is 0% when none of the nice-to-haves are there", () => {
    const e = evaluateListing(passingDemoFlat(), demo);
    expect(e.status === "passes" && [e.score, e.pointsMet, e.pointsPossible]).toEqual([0, 0, 12]);
  });

  it("weights high 3, medium 2, low 1 across all three", () => {
    // furnished (Meera, high 3) + power backup (Kavita, high 3) + near metro (Riya, low 1) = 7 of 12 → 58%
    const e = evaluateListing(
      passingDemoFlat({ features: has("attached_bathrooms", "lift", "parking", "furnished", "power_backup", "near_metro") }),
      demo,
    );
    expect(e.status === "passes" && [e.pointsMet, e.pointsPossible, e.score]).toEqual([7, 12, 58]);
  });

  it("is 100% when every nice-to-have is met", () => {
    const e = evaluateListing(passingDemoFlat({ features: has(...FEATURE_IDS) }), demo);
    expect(e.status === "passes" && e.score).toBe(100);
  });

  it("counts a feature once per person who wants it", () => {
    const both = {
      ...demo,
      riya: { ...demo.riya, features: { ...demo.riya.features, furnished: { level: "nice_to_have" as const, weight: "low" as const } } },
    };
    const e = evaluateListing(passingDemoFlat({ features: has("attached_bathrooms", "lift", "parking", "furnished") }), both);
    // furnished: Meera 3 + Riya 1 = 4 of 13
    expect(e.status === "passes" && [e.pointsMet, e.pointsPossible, e.score]).toEqual([4, 13, 31]);
  });

  it("lists each nice-to-have and whether it was met", () => {
    const e = evaluateListing(passingDemoFlat({ features: has("attached_bathrooms", "lift", "parking", "balcony") }), demo);
    if (e.status !== "passes") throw new Error("should pass");
    expect(e.niceToHaves.find((n) => n.feature === "balcony")).toEqual({ person: "riya", feature: "balcony", weight: "medium", points: 2, met: true });
    expect(e.niceToHaves.filter((n) => n.met)).toHaveLength(1);
  });

  it("has no score when nobody has nice-to-haves", () => {
    const plain: GroupPreferences = { riya: prefs(), meera: prefs(), kavita: prefs() };
    const e = evaluateListing(flat(), plain);
    expect(e.status === "passes" && e.score).toBeNull();
  });
});
