import { describe, expect, it } from "vitest";
import { cleanModelOutput, type ModelOutput } from "@/lib/listings/extracted";
import { FEATURE_IDS } from "@/config/options";
import { fetchListingPage, isSafeUrl, pageText } from "./fetchPage";

describe("link safety", () => {
  it.each([
    "http://localhost:3000/",
    "http://127.0.0.1/",
    "http://10.0.0.5/",
    "http://192.168.1.1/",
    "http://172.16.0.1/",
    "http://169.254.169.254/latest/meta-data/",
    "http://[::1]/",
    "http://0.0.0.0/",
    "file:///etc/passwd",
    "ftp://example.com/",
    "https://example.com:8080/",
    "https://user:pass@example.com/",
    "http://printer.local/",
  ])("refuses %s", async (u) => {
    expect(await isSafeUrl(new URL(u))).toBe(false);
  });

  it("allows a normal public https address", async () => {
    expect(await isSafeUrl(new URL("https://93.184.215.14/"))).toBe(true);
  });

  it("rejects text that isn't a link", async () => {
    expect(await fetchListingPage("my friend's flat")).toEqual({ ok: false, reason: "invalid_url" });
  });
});

describe("page text", () => {
  it("keeps the title, descriptions, structured data and visible text, and drops scripts", () => {
    const html = `<html><head><title>2 BHK Flat for Rent in Baner &amp; Balewadi</title>
      <meta property="og:description" content="Rent &#8377;32,000, 3rd floor">
      <script type="application/ld+json">{"@type":"Apartment","numberOfRooms":2}</script>
      <script>window.tracking = "ignore me"</script><style>.x{color:red}</style></head>
      <body><h1>Lovely flat</h1><p>Lift and covered parking</p></body></html>`;
    const text = pageText(html);
    expect(text).toContain("TITLE: 2 BHK Flat for Rent in Baner & Balewadi");
    expect(text).toContain("Rent ₹32,000, 3rd floor");
    expect(text).toContain('"numberOfRooms":2');
    expect(text).toContain("Lift and covered parking");
    expect(text).not.toContain("ignore me");
    expect(text).not.toContain("color:red");
  });
});

describe("cleaning the AI's answer", () => {
  const base: ModelOutput = {
    isRentalListing: true,
    rent: 32000,
    deposit: 100000,
    locality: "Near Balewadi High Street",
    area: "Baner",
    floor: 3,
    bedrooms: 2,
    bathrooms: 2,
    features: Object.fromEntries(FEATURE_IDS.map((f) => [f, "not_mentioned"])) as ModelOutput["features"],
    nickname: "2BHK near Balewadi High Street",
    notes: "No brokerage.",
  };

  it("keeps sensible values and adds the deposit to the notes", () => {
    const c = cleanModelOutput(base, "https://example.com/x");
    expect(c).toMatchObject({ rent: 32000, area: "Baner", floor: 3, bedrooms: 2, bathrooms: 2, url: "https://example.com/x" });
    expect(c.notes).toBe("Deposit ₹1,00,000. No brokerage.");
  });

  it("turns 'not stated' and out-of-range values into unknowns", () => {
    const c = cleanModelOutput({ ...base, rent: 0, floor: -1, bedrooms: 0, bathrooms: 12, area: "other", locality: " " });
    expect(c).toMatchObject({ rent: null, floor: null, bedrooms: null, bathrooms: null, area: null, locality: null });
  });

  it("keeps a ground floor (0) as a real floor", () => {
    expect(cleanModelOutput({ ...base, floor: 0 }).floor).toBe(0);
  });
});
