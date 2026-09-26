import type { NextRequest } from "next/server";
import { z } from "zod";
import { friendly, json, jsonError, readJson } from "@/lib/server/http";
import { ExtractionError, extractFromImages, extractFromPage, NotAListingError } from "@/lib/server/extractListing";
import { fetchListingPage } from "@/lib/server/fetchPage";

/** Screenshots are shrunk in the browser first; this is a safety cap per image (base64 chars). */
const MAX_IMAGE_CHARS = 2_000_000;

const bodySchema = z.union([
  z.object({ url: z.string().min(8).max(2000) }),
  z.object({
    images: z
      .array(
        z.object({
          mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
          data: z.string().max(MAX_IMAGE_CHARS).regex(/^[A-Za-z0-9+/=]+$/),
        }),
      )
      .min(1)
      .max(3),
  }),
]);

// Best-effort limit so one visitor can't use up the Gemini quota. Per server instance.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 12;
const recent = new Map<string, number[]>();
function tooMany(ip: string): boolean {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  recent.set(ip, hits);
  return hits.length > MAX_PER_WINDOW;
}

const MESSAGES = {
  invalid_url: "That doesn't look like a link to a listing. Copy the full address from your browser, starting with https://",
  blocked: "That website doesn't let apps read its pages. Take a screenshot of the ad and upload it instead.",
  unreachable: "We couldn't open that link. Check it opens in your browser, or upload a screenshot instead.",
  not_html: "That link isn't a web page we can read. Try a screenshot instead.",
  not_listing: "This doesn't look like a flat for rent. Double-check the link or screenshot.",
  failed: "We couldn't read the details this time. Try again, or fill the flat in by hand.",
};

/** POST { url } or { images } → the flat details we could read, for the confirm screen. */
export const POST = friendly(async (req: NextRequest) => {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (tooMany(ip)) return jsonError(429, "That's a lot of flats in a few minutes! Take a short break and try again.");

  const parsed = bodySchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "Paste a link, or upload up to 3 screenshots (JPG, PNG or WebP).");

  try {
    if ("url" in parsed.data) {
      const page = await fetchListingPage(parsed.data.url);
      if (!page.ok) return json({ error: MESSAGES[page.reason], code: page.reason }, 422);
      return json({ extracted: await extractFromPage(page.text, page.url), source: "link" });
    }
    return json({ extracted: await extractFromImages(parsed.data.images), source: "screenshot" });
  } catch (error) {
    if (error instanceof NotAListingError) return json({ error: MESSAGES.not_listing, code: "not_listing" }, 422);
    if (error instanceof ExtractionError) return json({ error: MESSAGES.failed, code: "failed" }, 502);
    throw error; // not configured / unexpected → friendly 503 from `friendly`
  }
});
