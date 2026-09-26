"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Card, Notice, Spinner } from "@/components/ui";
import type { FeatureId } from "@/config/options";
import type { PersonId } from "@/config/people";
import { cn } from "@/lib/cn";
import { planFromExtracted, type ConfirmPlan } from "@/lib/listings/draft";
import type { ExtractedListing } from "@/lib/listings/extracted";
import { shrinkImage } from "@/lib/listings/images";
import type { ListingAnchor } from "@/lib/listings/schema";
import { ListingForm } from "./ListingForm";
import { WhoPicker } from "./WhoPicker";

const MAX_SCREENSHOTS = 3;
const REMEMBER_KEY = "ghar:adding-as";

type Step =
  | { kind: "start" }
  | { kind: "reading"; what: "link" | "screenshot" }
  | { kind: "confirm"; plan: ConfirmPlan; extracted: ExtractedListing; source: "link" | "screenshot" }
  | { kind: "manual" };

interface Props {
  anchors: ListingAnchor[];
  mustHaves: FeatureId[];
  minBathrooms: number;
}

function remembered(): PersonId | null {
  try {
    const v = localStorage.getItem(REMEMBER_KEY);
    return v === "riya" || v === "meera" || v === "kavita" ? v : null;
  } catch {
    return null;
  }
}

/** Add a flat by pasting a link or uploading screenshots; the long form becomes a quick check. */
export function AddFlatFlow({ anchors, mustHaves, minBathrooms }: Props) {
  const [step, setStep] = useState<Step>({ kind: "start" });
  const [addedBy, setAddedBy] = useState<PersonId | null>(null);
  const [url, setUrl] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<{ message: string; suggestScreenshot: boolean } | null>(null);
  const [needWho, setNeedWho] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // Remember who's adding on this phone, so she doesn't pick herself every time.
  useEffect(() => {
    // Reading localStorage has to wait until we're in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAddedBy((current) => current ?? remembered());
  }, []);

  function chooseWho(id: PersonId) {
    setAddedBy(id);
    setNeedWho(false);
    try {
      localStorage.setItem(REMEMBER_KEY, id);
    } catch {
      // Private browsing: just don't remember.
    }
  }

  async function read(body: object, what: "link" | "screenshot") {
    if (!addedBy) {
      setNeedWho(true);
      return;
    }
    setError(null);
    setStep({ kind: "reading", what });
    try {
      const res = await fetch("/api/listings/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(45_000),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.extracted) {
        setError({
          message: data?.error ?? "We couldn't read that listing. Try again, or fill it in by hand.",
          suggestScreenshot: data?.code === "blocked" || data?.code === "unreachable" || data?.code === "not_html",
        });
        setStep({ kind: "start" });
        return;
      }
      const extracted = data.extracted as ExtractedListing;
      setStep({
        kind: "confirm",
        extracted,
        source: data.source,
        plan: planFromExtracted(extracted, anchors, addedBy, mustHaves, minBathrooms),
      });
    } catch {
      setError({ message: "That took too long or the connection dropped. Please try again.", suggestScreenshot: false });
      setStep({ kind: "start" });
    }
  }

  async function readScreenshots() {
    if (!files.length) return;
    try {
      const images = await Promise.all(files.map(shrinkImage));
      await read({ images }, "screenshot");
    } catch {
      setError({ message: "We couldn't open those images. Try a regular screenshot (PNG or JPG).", suggestScreenshot: false });
    }
  }

  const startOver = () => {
    setStep({ kind: "start" });
    setUrl("");
    setFiles([]);
  };

  if (step.kind === "reading") {
    return (
      <Card className="flex flex-col items-center gap-3 py-14 text-center">
        <Spinner className="size-6" />
        <p className="font-display text-xl font-semibold">
          Reading the {step.what === "link" ? "listing" : "screenshot"}…
        </p>
        <p className="text-sm text-cocoa-soft">This usually takes a few seconds.</p>
      </Card>
    );
  }

  if (step.kind === "confirm") {
    return (
      <ListingForm
        key={JSON.stringify(step.extracted)}
        anchors={anchors}
        initial={step.plan.draft}
        confirm={{
          mustAsk: step.plan.mustAsk,
          notMentioned: step.plan.notMentioned,
          missing: step.plan.missing,
          locality: step.extracted.locality,
          source: step.source,
        }}
        onStartOver={startOver}
        onAddAnother={startOver}
      />
    );
  }

  if (step.kind === "manual") {
    return (
      <div className="flex flex-col gap-4">
        <button type="button" onClick={() => setStep({ kind: "start" })} className="self-start text-sm font-bold text-cocoa-soft underline underline-offset-2">
          ← Paste a link or screenshot instead
        </button>
        <ListingForm anchors={anchors} />
      </div>
    );
  }

  const urlLooksOk = /^https?:\/\/\S+\.\S+/i.test(url.trim());

  return (
    <div className="flex flex-col gap-5">
      <Card className="p-5">
        <h2 className="font-display text-xl font-semibold">Who&apos;s adding this flat?</h2>
        <div className="mt-4">
          <WhoPicker value={addedBy} onChange={chooseWho} />
        </div>
        {needWho && (
          <p role="alert" className="mt-2 text-sm font-semibold text-terracotta-deep">
            Pick who&apos;s adding it first.
          </p>
        )}
      </Card>

      {error && (
        <Notice tone="error">
          <p>{error.message}</p>
          {error.suggestScreenshot && (
            <Button type="button" variant="secondary" className="mt-3 px-4 py-2 text-sm" onClick={() => fileInput.current?.click()}>
              Upload a screenshot
            </Button>
          )}
        </Notice>
      )}

      <Card className="p-5">
        <h2 className="font-display text-xl font-semibold">Paste the link</h2>
        <p className="mt-1 text-sm text-cocoa-soft">From MagicBricks, NoBroker or any listing site. We&apos;ll fill in the details for you.</p>
        <form
          className="mt-4 flex flex-col gap-3 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (urlLooksOk) void read({ url: url.trim() }, "link");
          }}
        >
          <label htmlFor="listing-url" className="sr-only">
            Listing link
          </label>
          <input
            id="listing-url"
            type="url"
            inputMode="url"
            autoComplete="off"
            placeholder="https://…"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full rounded-xl border-2 border-line bg-white px-3 py-3 outline-none focus:border-cocoa-soft"
          />
          <Button type="submit" color="terracotta" disabled={!urlLooksOk} className="shrink-0">
            Read listing
          </Button>
        </form>
      </Card>

      <div className="flex items-center gap-3 text-sm font-bold text-cocoa-soft" aria-hidden>
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>

      <Card className="p-5">
        <h2 className="font-display text-xl font-semibold">Upload screenshots</h2>
        <p className="mt-1 text-sm text-cocoa-soft">
          Works for anything: WhatsApp forwards, Instagram, Facebook groups, or sites that don&apos;t allow links. Up to{" "}
          {MAX_SCREENSHOTS}.
        </p>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          aria-label="Choose screenshots"
          onChange={(e) => {
            const picked = [...(e.target.files ?? [])].slice(0, MAX_SCREENSHOTS);
            setFiles(picked);
            e.target.value = "";
          }}
        />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button type="button" variant="secondary" onClick={() => fileInput.current?.click()}>
            {files.length ? "Choose different ones" : "Choose screenshots"}
          </Button>
          {files.length > 0 && (
            <Button type="button" color="terracotta" onClick={readScreenshots}>
              Read {files.length} screenshot{files.length === 1 ? "" : "s"}
            </Button>
          )}
        </div>
        {files.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2 text-xs text-cocoa-soft">
            {files.map((f) => (
              <li key={f.name + f.size} className={cn("max-w-48 truncate rounded-full bg-cream-deep px-3 py-1")}>
                🖼️ {f.name}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <button
        type="button"
        onClick={() => setStep({ kind: "manual" })}
        className="self-center text-sm font-bold text-cocoa-soft underline underline-offset-2 hover:text-cocoa"
      >
        Fill it in by hand instead
      </button>
    </div>
  );
}
