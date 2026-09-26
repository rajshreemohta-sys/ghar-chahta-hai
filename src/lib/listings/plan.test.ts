import { describe, expect, it } from "vitest";
import { FEATURE_IDS } from "@/config/options";
import { planFromExtracted } from "./draft";
import type { ExtractedListing } from "./extracted";
import type { ListingAnchor } from "./schema";

const anchors: ListingAnchor[] = [
  { person: "riya", label: "Gym and family in Viman Nagar", area: "Viman Nagar" },
  { person: "kavita", label: "Office in Hinjewadi", area: "Hinjewadi" },
];
const allUnknown = Object.fromEntries(FEATURE_IDS.map((f) => [f, "not_mentioned"])) as ExtractedListing["features"];
const read = (over: Partial<ExtractedListing> = {}): ExtractedListing => ({
  rent: 42000, area: "Baner", locality: "Baner", floor: 5, bedrooms: 3, bathrooms: 2,
  features: { ...allUnknown, parking: "yes", balcony: "yes", ac: "no" },
  nickname: "3BHK in Baner", notes: "", url: "https://example.com/flat", ...over,
});
const mustHaves = ["lift", "parking", "attached_bathrooms"] as const;

describe("confirm plan", () => {
  it("asks only about must-haves the ad doesn't mention", () => {
    const plan = planFromExtracted(read(), anchors, "meera", [...mustHaves], 1);
    expect(plan.mustAsk).toEqual(["lift", "attached_bathrooms"]); // parking was mentioned
    expect(plan.missing).toEqual([]);
    expect(plan.notMentioned).not.toContain("lift");
    expect(plan.notMentioned).toContain("washing_machine");
  });

  it("fills the draft from what was read, with travel estimates", () => {
    const { draft } = planFromExtracted(read(), anchors, "meera", [...mustHaves], 1);
    expect(draft).toMatchObject({ addedBy: "meera", rent: "42000", area: "Baner", floor: "5", nickname: "3BHK in Baner", url: "https://example.com/flat" });
    expect(draft.features.parking).toBe(true);
    expect(draft.features.ac).toBe(false);
    expect(draft.commutes.every((c) => c.minutes !== "" && !c.edited)).toBe(true);
  });

  it("doesn't ask about a lift for a ground-floor flat", () => {
    expect(planFromExtracted(read({ floor: 0 }), anchors, "meera", [...mustHaves], 1).mustAsk).toEqual(["attached_bathrooms"]);
  });

  it("asks for the basics the ad left out", () => {
    const plan = planFromExtracted(read({ rent: null, area: null, floor: null, bathrooms: null }), anchors, "riya", [], 2);
    expect(plan.missing).toEqual(["rent", "area", "floor", "bathrooms"]);
    expect(plan.draft.commutes.every((c) => c.minutes === "")).toBe(true); // no area, no estimate
  });

  it("only asks about bathrooms when someone needs more than one", () => {
    expect(planFromExtracted(read({ bathrooms: null }), anchors, "riya", [], 1).missing).toEqual([]);
  });
});
