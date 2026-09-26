"use client";

import { useState, type ReactNode } from "react";
import { Avatar, Button, ButtonLink, Card, Notice, PersonChip, Spinner, Stepper } from "@/components/ui";
import { FEATURES, PUNE_AREAS, type PuneArea } from "@/config/options";
import { getPerson, people } from "@/config/people";
import { colorClasses } from "@/config/theme";
import { cn } from "@/lib/cn";
import { formatRupees } from "@/lib/format";
import { emptyListingDraft, estimateMinutes, validateListing, withArea, type ListingDraft } from "@/lib/listings/draft";
import { floorLabel, listingName, type Listing, type ListingAnchor } from "@/lib/listings/schema";
import { parseNumber } from "@/lib/preferences/draft";
import { FieldError } from "../preferences/FieldError";

/** Text field styling. `size` sets the width (full by default; narrow for numbers). */
const inputClass = (invalid?: boolean, size: "full" | "narrow" = "full") =>
  cn(
    "rounded-xl border-2 bg-white px-3 py-3 outline-none transition focus:border-cocoa-soft",
    size === "full" ? "mt-1 w-full" : "w-24 text-center font-bold",
    invalid ? "border-terracotta" : "border-line",
  );

function Section({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <Card className="p-5">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      {hint && <p className="mt-1 text-sm leading-relaxed text-cocoa-soft">{hint}</p>}
      <div className="mt-4">{children}</div>
    </Card>
  );
}

function Label({ htmlFor, children, optional }: { htmlFor: string; children: ReactNode; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-semibold text-cocoa-soft">
      {children}
      {optional && <span className="font-normal"> (optional)</span>}
    </label>
  );
}

async function postListing(input: unknown): Promise<{ ok: true; listing: Listing } | { ok: false; error: string }> {
  try {
    const res = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(12000),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, error: body?.error ?? "Something went wrong on our side. Please try again." };
    return { ok: true, listing: body.listing };
  } catch {
    return { ok: false, error: "We couldn't connect just now. Check your internet and try again." };
  }
}

export function ListingForm({ anchors }: { anchors: ListingAnchor[] }) {
  const [draft, setDraft] = useState<ListingDraft>(() => emptyListingDraft(anchors));
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saved, setSaved] = useState<Listing | null>(null);

  const update = (patch: Partial<ListingDraft> | ((d: ListingDraft) => Partial<ListingDraft>)) => {
    setDraft((d) => ({ ...d, ...(typeof patch === "function" ? patch(d) : patch) }));
    setSubmitError(null);
  };

  const validation = validateListing(draft);
  const errors = tried && !validation.ok ? validation.errors : {};
  const rent = parseNumber(draft.rent);
  const adder = draft.addedBy ? getPerson(draft.addedBy)! : null;

  async function submit() {
    if (saving) return;
    setTried(true);
    if (!validation.ok) {
      const count = Object.keys(validation.errors).length;
      setSubmitError(count === 1 ? validation.first : `A few things need filling in (${count}). They're marked above.`);
      // Bring the first problem into view once the error messages have rendered.
      requestAnimationFrame(() =>
        document.querySelector("[role=alert]")?.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
      return;
    }
    setSaving(true);
    setSubmitError(null);
    const result = await postListing(validation.input);
    setSaving(false);
    if (result.ok) {
      setSaved(result.listing);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setSubmitError(result.error);
    }
  }

  if (saved) {
    return (
      <Card tone={getPerson(saved.addedBy)!.color} className="flex flex-col items-center py-10 text-center">
        <p className="text-4xl" aria-hidden>
          🏠
        </p>
        <h2 className="mt-2 font-display text-2xl font-semibold">Added {listingName(saved)}!</h2>
        <p className="mt-2 text-cocoa-soft">
          {formatRupees(saved.rent)} a month · {saved.area} · {floorLabel(saved.floor)}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button
            type="button"
            color={getPerson(saved.addedBy)!.color}
            onClick={() => {
              setDraft(emptyListingDraft(anchors, saved.addedBy));
              setTried(false);
              setSaved(null);
            }}
          >
            Add another flat
          </Button>
          <ButtonLink href="/listings" variant="secondary">
            See all flats
          </ButtonLink>
        </div>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <Section title="Who's adding this flat?">
        <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Who's adding this flat?">
          {people.map((person) => {
            const active = draft.addedBy === person.id;
            const color = colorClasses[person.color];
            return (
              <button
                key={person.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => update({ addedBy: person.id })}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-2xl border-2 px-2 py-3 font-bold transition",
                  active ? cn(color.soft, color.border) : "border-transparent bg-cream-deep/60 hover:bg-cream-deep",
                )}
              >
                <Avatar person={person} size="sm" />
                {person.name}
              </button>
            );
          })}
        </div>
        <FieldError message={errors.addedBy} />
      </Section>

      <Section title="The basics">
        <div className="flex flex-col gap-4">
          <div>
            <Label htmlFor="rent">Monthly rent for the whole flat</Label>
            <div
              className={cn(
                "mt-1 flex items-center rounded-xl border-2 bg-white px-3 focus-within:border-cocoa-soft",
                errors.rent ? "border-terracotta" : "border-line",
              )}
            >
              <span className="text-lg font-bold text-cocoa-soft">₹</span>
              <input
                id="rent"
                inputMode="numeric"
                autoComplete="off"
                placeholder="45,000"
                value={draft.rent}
                onChange={(e) => update({ rent: e.target.value })}
                className="w-full bg-transparent px-2 py-3 text-lg font-bold outline-none placeholder:text-cocoa-soft/40"
              />
            </div>
            {!errors.rent && Number.isFinite(rent) && rent > 0 && (
              <p className="mt-1 text-sm text-cocoa-soft">
                {formatRupees(rent)} a month, about {formatRupees(Math.round(rent / people.length))} each if split equally.
              </p>
            )}
            <FieldError message={errors.rent} />
          </div>

          <div>
            <Label htmlFor="area">Area</Label>
            <select
              id="area"
              value={draft.area}
              onChange={(e) => update((d) => withArea(d, e.target.value as PuneArea | "", anchors))}
              className={inputClass(!!errors.area)}
            >
              <option value="">Pick an area…</option>
              {PUNE_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
            <FieldError message={errors.area} />
          </div>

          <div>
            <Label htmlFor="nickname" optional>
              Nickname, so you can tell flats apart
            </Label>
            <input
              id="nickname"
              value={draft.nickname}
              onChange={(e) => update({ nickname: e.target.value })}
              placeholder={draft.area ? `Flat in ${draft.area}` : "3BHK near the metro"}
              className={inputClass(!!errors.nickname)}
            />
            <FieldError message={errors.nickname} />
          </div>

          <div>
            <Label htmlFor="url" optional>
              Link to the listing
            </Label>
            <input
              id="url"
              type="url"
              inputMode="url"
              value={draft.url}
              onChange={(e) => update({ url: e.target.value })}
              placeholder="https://…"
              className={inputClass(!!errors.url)}
            />
            <FieldError message={errors.url} />
          </div>
        </div>
      </Section>

      <Section title="The building">
        <div className="flex flex-col gap-5">
          <div>
            <Label htmlFor="floor">Which floor?</Label>
            <div className="flex items-center gap-3">
              <input
                id="floor"
                inputMode="numeric"
                value={draft.floor}
                onChange={(e) => update({ floor: e.target.value.replace(/\D/g, "").slice(0, 2) })}
                placeholder="0"
                className={cn(inputClass(!!errors.floor, "narrow"), "mt-1")}
              />
              <span className="mt-1 text-sm text-cocoa-soft">
                {draft.floor === "" ? "0 for ground floor" : floorLabel(parseNumber(draft.floor))}
              </span>
            </div>
            <FieldError message={errors.floor} />
          </div>
          <div>
            <p id="bedrooms-label" className="mb-2 text-sm font-semibold text-cocoa-soft">
              Bedrooms
            </p>
            <Stepper
              id="bedrooms-label"
              label="bedrooms"
              value={draft.bedrooms}
              min={1}
              max={6}
              onChange={(bedrooms) => update({ bedrooms })}
              format={(n) => `${n} bedroom${n === 1 ? "" : "s"}`}
            />
          </div>
          <div>
            <p id="bathrooms-label" className="mb-2 text-sm font-semibold text-cocoa-soft">
              Bathrooms
            </p>
            <Stepper
              id="bathrooms-label"
              label="bathrooms"
              value={draft.bathrooms}
              min={1}
              max={6}
              onChange={(bathrooms) => update({ bathrooms })}
              format={(n) => `${n} bathroom${n === 1 ? "" : "s"}`}
            />
          </div>
        </div>
      </Section>

      <Section title="What does it have?" hint="Tap everything this flat has. Leave the rest untapped.">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Features this flat has">
          {FEATURES.map((feature) => {
            const has = draft.features[feature.id];
            return (
              <button
                key={feature.id}
                type="button"
                aria-pressed={has}
                onClick={() => update((d) => ({ features: { ...d.features, [feature.id]: !d.features[feature.id] } }))}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-bold transition active:scale-95",
                  has ? "border-sage bg-sage-soft text-sage-deep" : "border-line bg-white text-cocoa-soft hover:bg-cream-deep",
                )}
              >
                <span aria-hidden>{has ? "✓" : feature.emoji}</span>
                {feature.label}
              </button>
            );
          })}
        </div>
      </Section>

      {anchors.length > 0 && (
        <Section
          title="Getting around"
          hint="How long from this flat to each of your places? We've filled in rough estimates. Check a map app and fix them if you can."
        >
          <ul className="flex flex-col gap-4">
            {anchors.map((anchor, i) => {
              const commute = draft.commutes[i];
              const estimate = estimateMinutes(draft.area, anchor);
              const error = errors[`commutes.${i}`];
              return (
                <li key={`${anchor.person}-${anchor.label}`}>
                  <p className="leading-relaxed">
                    <PersonChip id={anchor.person} /> <span className="font-semibold">{anchor.label}</span>
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <input
                      id={`commute-${i}`}
                      aria-label={`Minutes to ${anchor.label}`}
                      inputMode="numeric"
                      value={commute.minutes}
                      onChange={(e) =>
                        update((d) => ({
                          commutes: d.commutes.map((c, j) =>
                            j === i ? { ...c, minutes: e.target.value.replace(/\D/g, "").slice(0, 3), edited: true } : c,
                          ),
                        }))
                      }
                      placeholder="—"
                      className={inputClass(!!error, "narrow")}
                    />
                    <span className="text-cocoa-soft">minutes</span>
                    {!commute.edited && commute.minutes !== "" && (
                      <span className="rounded-full bg-cream-deep px-2.5 py-1 text-xs font-bold text-cocoa-soft">estimate</span>
                    )}
                    {commute.edited && estimate !== null && (
                      <span className="text-xs text-cocoa-soft">our estimate was ~{estimate}</span>
                    )}
                  </div>
                  {!anchor.area && !commute.minutes && (
                    <p className="mt-1 text-xs text-cocoa-soft">We don&apos;t know where this is, so please add the time yourself.</p>
                  )}
                  <FieldError message={error} />
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section title="Anything else?">
        <Label htmlFor="notes" optional>
          Notes
        </Label>
        <textarea
          id="notes"
          rows={3}
          value={draft.notes}
          onChange={(e) => update({ notes: e.target.value })}
          placeholder="Owner seems nice, deposit is 2 months, visit on Saturday…"
          className={cn(inputClass(!!errors.notes), "resize-y")}
        />
        <FieldError message={errors.notes} />
      </Section>

      {submitError && <Notice tone="error">{submitError}</Notice>}

      <div className="sticky bottom-0 -mx-4 bg-gradient-to-t from-cream via-cream to-cream/0 px-4 pb-5 pt-6 sm:-mx-6 sm:px-6">
        <Button type="button" fullWidth color={adder?.color} onClick={submit} disabled={saving} aria-busy={saving}>
          {saving ? (
            <>
              <Spinner className="size-4" /> Adding…
            </>
          ) : (
            "Add this flat"
          )}
        </Button>
      </div>
    </div>
  );
}
