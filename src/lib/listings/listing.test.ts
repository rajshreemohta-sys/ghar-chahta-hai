import { describe, expect, it } from "vitest";
import { commutesMatchAnchors, floorLabel, listingName, type ListingAnchor } from "./schema";
import { emptyListingDraft, validateListing, withArea } from "./draft";

const anchors: ListingAnchor[] = [
  { person: "riya", label: "Gym and family in Viman Nagar", area: "Viman Nagar" },
  { person: "kavita", label: "Office in Hinjewadi", area: "Hinjewadi" },
];

const filled = () => {
  const d = withArea(emptyListingDraft(anchors, "meera"), "Baner", anchors);
  return { ...d, rent: "45,000", floor: "3", features: { ...d.features, lift: true, parking: true } };
};

describe("listing draft", () => {
  it("fills commute estimates from the flat's area", () => {
    const d = withArea(emptyListingDraft(anchors), "Wakad", anchors);
    expect(d.commutes.map((c) => Number(c.minutes))).toEqual([expect.any(Number), expect.any(Number)]);
    expect(Number(d.commutes[1].minutes)).toBeLessThan(Number(d.commutes[0].minutes)); // Wakad is near Hinjewadi
  });

  it("keeps a travel time someone typed when the area changes", () => {
    let d = withArea(emptyListingDraft(anchors), "Wakad", anchors);
    d = { ...d, commutes: d.commutes.map((c, i) => (i === 0 ? { ...c, minutes: "65", edited: true } : c)) };
    d = withArea(d, "Kharadi", anchors);
    expect(d.commutes[0].minutes).toBe("65");
    expect(d.commutes[1].minutes).not.toBe("");
  });

  it("leaves the time blank for a place with no known area", () => {
    const unknown: ListingAnchor[] = [{ person: "meera", label: "My gym", area: null }];
    expect(withArea(emptyListingDraft(unknown), "Baner", unknown).commutes[0].minutes).toBe("");
  });

  it("accepts a complete flat and parses '45,000'", () => {
    const r = validateListing(filled());
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.input.rent).toBe(45000);
  });

  it("gives friendly, per-field errors", () => {
    const r = validateListing({ ...filled(), addedBy: null, rent: "", area: "", floor: "", url: "not a link" });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors.addedBy).toBe("Pick who's adding this flat.");
    expect(r.errors.rent).toBe("Enter the monthly rent for the whole flat.");
    expect(r.errors.area).toBe("Pick the area the flat is in.");
    expect(r.errors.url).toMatch(/link doesn't look right/);
    expect(r.errors.floor).toBe("Enter the floor (0 for ground).");
  });

  it("flags a missing travel time on the right place", () => {
    const d = filled();
    d.commutes[1] = { ...d.commutes[1], minutes: "" };
    const r = validateListing(d);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors["commutes.1"]).toBe("Add the travel time in minutes.");
  });
});

describe("listing helpers", () => {
  it("checks commute entries match the current places exactly", () => {
    const entries = anchors.map((a) => ({ person: a.person, anchorLabel: a.label, minutes: 20 }));
    expect(commutesMatchAnchors(entries, anchors)).toBe(true);
    expect(commutesMatchAnchors(entries.slice(1), anchors)).toBe(false);
    expect(commutesMatchAnchors([...entries, entries[0]], anchors)).toBe(false);
    expect(commutesMatchAnchors([{ ...entries[0], anchorLabel: "Old gym" }, entries[1]], anchors)).toBe(false);
  });

  it("names and floors read naturally", () => {
    expect(listingName({ nickname: "", area: "Baner" })).toBe("Flat in Baner");
    expect(listingName({ nickname: "2BHK near the mall", area: "Baner" })).toBe("2BHK near the mall");
    expect([0, 1, 2, 3, 4, 11, 12, 13, 21, 22].map(floorLabel)).toEqual([
      "Ground floor", "1st floor", "2nd floor", "3rd floor", "4th floor",
      "11th floor", "12th floor", "13th floor", "21st floor", "22nd floor",
    ]);
  });
});
