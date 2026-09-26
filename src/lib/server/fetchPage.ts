import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * Fetches ONE listing page someone pasted, like a link preview would.
 * Safety: only public http(s) addresses (no internal/private hosts), every
 * redirect re-checked, a timeout and a size cap. It never tries to get
 * around a site that blocks automated requests; it just reports "blocked".
 */

const TIMEOUT_MS = 10_000;
const MAX_BYTES = 3_000_000;
const MAX_REDIRECTS = 3;
/** Text sent to the AI is capped so requests stay quick and cheap. */
const MAX_TEXT_CHARS = 40_000;

export type PageResult =
  | { ok: true; url: string; text: string }
  | { ok: false; reason: "invalid_url" | "blocked" | "unreachable" | "not_html" };

function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
      (a === 169 && b === 254) || // link-local, cloud metadata
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith("::ffff:")) return isPrivateAddress(v6.slice(7));
  return v6 === "::" || v6 === "::1" || v6.startsWith("fc") || v6.startsWith("fd") || v6.startsWith("fe8") || v6.startsWith("ff");
}

export async function isSafeUrl(url: URL): Promise<boolean> {
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  if (url.port && url.port !== "80" && url.port !== "443") return false;
  if (url.username || url.password) return false;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal") || host.endsWith(".local")) return false;
  try {
    const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
    return addresses.length > 0 && addresses.every((a) => !isPrivateAddress(a.address));
  } catch {
    return false;
  }
}

async function readCapped(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      break;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

const BLOCK_SIGNS = /captcha|access denied|just a moment|verify you are (a )?human|are you a robot|unusual traffic|enable javascript and cookies/i;

export async function fetchListingPage(raw: string): Promise<PageResult> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, reason: "invalid_url" };
  }

  const signal = AbortSignal.timeout(TIMEOUT_MS);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!(await isSafeUrl(url))) return { ok: false, reason: "invalid_url" };

    let res: Response;
    try {
      res = await fetch(url, {
        redirect: "manual",
        signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; GharChahtaHai/1.0; +https://ghar-chahta-hai.vercel.app)",
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "en-IN,en;q=0.9",
        },
      });
    } catch {
      return { ok: false, reason: "unreachable" };
    }

    if (res.status >= 300 && res.status < 400) {
      const next = res.headers.get("location");
      if (!next) return { ok: false, reason: "unreachable" };
      url = new URL(next, url);
      continue;
    }
    if ([401, 403, 406, 429, 451, 503].includes(res.status)) return { ok: false, reason: "blocked" };
    if (!res.ok) return { ok: false, reason: "unreachable" };
    if (!(res.headers.get("content-type") ?? "").includes("html")) return { ok: false, reason: "not_html" };

    const html = await readCapped(res);
    const text = pageText(html);
    // A tiny page with bot-check wording is a block page, not a listing.
    if (text.length < 1500 && BLOCK_SIGNS.test(text)) return { ok: false, reason: "blocked" };
    return { ok: true, url: url.toString(), text };
  }
  return { ok: false, reason: "unreachable" };
}

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&#8377;|&#x20b9;/gi, "₹");

/** Title, meta descriptions, structured data and visible text: what a reader would see. */
export function pageText(html: string): string {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const metas = [...html.matchAll(/<meta[^>]+(?:name|property)=["'](?:og:title|og:description|description|twitter:description)["'][^>]*>/gi)]
    .map((m) => m[0].match(/content=["']([^"']*)["']/i)?.[1] ?? "")
    .filter(Boolean);
  const jsonLd = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1].trim());
  const body = html
    .replace(/<(script|style|noscript|svg|iframe|template)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(br|p|div|li|tr|h[1-6]|section|article)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");

  const parts = [
    `TITLE: ${decode(title).trim()}`,
    metas.length ? `DESCRIPTION: ${metas.map(decode).join(" | ")}` : "",
    jsonLd.length ? `STRUCTURED DATA: ${jsonLd.join("\n").slice(0, 8000)}` : "",
    `PAGE TEXT:\n${decode(body)
      .split("\n")
      .map((l) => l.replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .join("\n")}`,
  ];
  return parts.filter(Boolean).join("\n\n").slice(0, MAX_TEXT_CHARS);
}
