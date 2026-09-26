"use client";

import { useState, type ReactNode } from "react";
import { Button, ButtonLink, Card, Notice, PersonChip, Spinner, Stepper } from "@/components/ui";
import { FEATURES, featureLabel, PUNE_AREAS, type FeatureId, type PuneArea } from "@/config/options";
import { getPerson, people, type PersonId } from "@/config/people";
import { cn } from "@/lib/cn";
import { formatRupees } from "@/lib/format";
import {
  emptyListingDraft,
  estimateMinutes,
  validateListing,
  withArea,
  type ListingDraft,
  type ListingErrors,
  type MissingField,
} from "@/lib/listings/draft";
import { floorLabel, listingName, type Listing, type ListingAnchor } from "@/lib/listings/schema";
import { parseNumber } from "@/lib/preferences/draft";
import { FieldError } from "../preferences/FieldError";
import { WhoPicker } from "./WhoPicker";

/** Text field styling. `size` sets the width (full by default; narrow for numbers). */
const inputClass = (invalid?: boolean, size: "full" | "narrow" = "full") =>
  cn(
    "rounded-xl border-2 bg-white px-3 py-3 outline-none transition focus:border-cocoa-soft",
    size === "full" ? "mt-1 w-full" : "w-24 text-center font-bold",
    invalid ? "border-terracotta" : "border-line",
  );

/**
 * A form section. When `summary` is given it starts folded, showing just the
 * summary and an Edit button, unless `open` is set (missing info or an error).
 */
function Section({
  title,
  hint,
  summary,
  open: mustOpen,
  children,
}: {
  title: string;
  hint?: ReactNode;
  summary?: ReactNode;
  open?: boolean;
  children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const folded = summary !== undefined && !mustOpen && !expanded;
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-xl font-semibold">{title}</h2>
        {folded && (
          <button type="button" onClick={() => setExpanded(true)} className="shrink-0 rounded-full px-3 py-1 text-sm font-bold hover:bg-cream-deep">
            Edit
          </button>
        )}
      </div>
      {folded ? (
        <div className="mt-1 text-sm leading-relaxed text-cocoa-soft">{summary}</div>
      ) : (
        <>
          {hint && <p className="mt-1 text-sm leading-relaxed text-cocoa-soft">{hint}</p>}
          <div className="mt-4">{children}</div>
        </>
      )}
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

/** Extra context when the form opens pre-filled from a link or screenshot. */
export interface ConfirmContext {
  mustAsk: FeatureId[];
  notMentioned: FeatureId[];
  missing: MissingField[];
  locality: string | null;
  source: "link" | "screenshot";
}

const SECTION_OF: Record<string, string> = {
  addedBy: "who",
  rent: "basics",
  area: "basics",
  nickname: "basics",
  url: "basics",
  floor: "building",
  notes: "notes",
};

interface Props {
  anchors: ListingAnchor[];
  initial?: ListingDraft;
  /** Present = the short "check what we found" version of the form. */
  confirm?: ConfirmContext;
  /** Called by "Add another flat" after saving (defaults to resetting this form). */
  onAddAnother?: (addedBy: PersonId) => void;
  onStartOver?: () => void;
}

export function ListingForm({ anchors, initial, confirm, onAddAnother, onStartOver }: Props) {
  const [draft, setDraft] = useState<ListingDraft>(() => initial ?? emptyListingDraft(anchors));
  const [answers, setAnswers] = useState<Partial<Record<FeatureId, boolean>>>({});
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saved, setSaved] = useState<Listing | null>(null);

  const update = (patch: Partial<ListingDraft> | ((d: ListingDraft) => Partial<ListingDraft>)) => {
    setDraft((d) => ({ ...d, ...(typeof patch === "function" ? patch(d) : patch) }));
    setSubmitError(null);
  };

  const answer = (feature: FeatureId, has: boolean) => {
    setAnswers((a) => ({ ...a, [feature]: has }));
    update((d) => ({ features: { ...d.features, [feature]: has } }));
  };

  const validation = validateListing(draft);
  const unanswered = confirm?.mustAsk.filter((f) => answers[f] === undefined) ?? [];
  const errors: ListingErrors = tried && !validation.ok ? { ...validation.errors } : {};
  if (tried && unanswered.length) errors.questions = "Answer these so nobody's flat gets ruled out by mistake.";
  const problemSections = new Set(
    Object.keys(errors).map((k) => (k.startsWith("commutes.") ? "around" : (SECTION_OF[k] ?? k))),
  );
  const missing = new Set(confirm?.missing ?? []);

  const rent = parseNumber(draft.rent);
  const adder = draft.addedBy ? getPerson(draft.addedBy)! : null;

  async function submit() {
    if (saving) return;
    setTried(true);
    const problems = (validation.ok ? 0 : Object.keys(validation.errors).length) + (unanswered.length ? 1 : 0);
    if (!validation.ok || unanswered.length) {
      setSubmitError(
        problems === 1
          ? unanswered.length
            ? "Answer the quick questions at the top first."
            : (validation.ok ? "" : validation.first)
          : `A few things need filling in (${problems}). They're marked above.`,
      );
      // Bring the first problem into view once the error messages have rendered.
      requestAnimationFrame(() => document.querySelector("[role=alert]")?.scrollIntoView({ behavior: "smooth", block: "center" }));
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
    const color = getPerson(saved.addedBy)!.color;
    return (
      <Card tone={color} className="flex flex-col items-center py-10 text-center">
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
            color={color}
            onClick={() => {
              if (onAddAnother) return onAddAnother(saved.addedBy);
              setDraft(emptyListingDraft(anchors, saved.addedBy));
              setAnswers({});
              setTried(false);
              setSaved(null);
            }}
          >
            Add another flat
          </Button>
          <ButtonLink href="/review" variant="secondary">
            Review flats
          </ButtonLink>
        </div>
      </Card>
    );
  }

  const has = FEATURES.filter((f) => draft.features[f.id]);
  const short = !!confirm; // pre-filled from a link/screenshot: fold what's already known

  return (
    <div className="flex flex-col gap-5">
      {confirm && (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-semibold">Here&apos;s what we found</h2>
            <p className="text-sm text-cocoa-soft">
              Read from your {confirm.source === "link" ? "link" : "screenshot"}. Check it looks right, then add it.
            </p>
          </div>
          {onStartOver && (
            <button type="button" onClick={onStartOver} className="text-sm font-bold text-cocoa-soft underline underline-offset-2 hover:text-cocoa">
              Start over
            </button>
          )}
        </div>
      )}

      {confirm && confirm.mustAsk.length > 0 && (
        <Card tone="mustard" className="p-5">
          <h2 className="font-display text-xl font-semibold">
            {confirm.mustAsk.length === 1 ? "One quick question" : `${confirm.mustAsk.length} quick questions`}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-cocoa-soft">
            The ad doesn&apos;t say, and {confirm.mustAsk.length === 1 ? "it's" : "these are"} someone&apos;s must-have. Check the
            ad, photos or ask the owner.
          </p>
          <ul className="mt-4 flex flex-col gap-3">
            {confirm.mustAsk.map((feature) => (
              <li key={feature} className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">
                  <span aria-hidden>{FEATURES.find((f) => f.id === feature)?.emoji}</span> {featureLabel(feature)}?
                </span>
                <span className="flex gap-2" role="radiogroup" aria-label={featureLabel(feature)}>
                  {([true, false] as const).map((yes) => (
                    <button
                      key={String(yes)}
                      type="button"
                      role="radio"
                      aria-checked={answers[feature] === yes}
                      onClick={() => answer(feature, yes)}
                      className={cn(
                        "min-w-16 rounded-full border px-4 py-2 text-sm font-bold transition",
                        answers[feature] === yes
                          ? yes
                            ? "border-sage bg-sage text-white"
                            : "border-cocoa bg-cocoa text-cream"
                          : "border-line bg-white hover:bg-cream-deep",
                      )}
                    >
                      {yes ? "Yes" : "No"}
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <FieldError message={errors.questions} />
        </Card>
      )}

      <Section
        title="Who's adding this flat?"
        summary={short && adder ? <PersonChip id={adder.id} /> : undefined}
        open={problemSections.has("who")}
      >
        <WhoPicker value={draft.addedBy} onChange={(addedBy) => update({ addedBy })} />
        <FieldError message={errors.addedBy} />
      </Section>

      <Section
        title="The basics"
        summary={
          short
            ? `${Number.isFinite(rent) ? formatRupees(rent) : "?"} a month · ${draft.area || "?"}${draft.nickname ? ` · “${draft.nickname}”` : ""}`
            : undefined
        }
        open={missing.has("rent") || missing.has("area") || problemSections.has("basics")}
      >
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
            {missing.has("area") && confirm?.locality && (
              <p className="mt-1 text-sm text-cocoa-soft">The ad says: “{confirm.locality}”. Pick the closest area.</p>
            )}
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

      <Section
        title="The building"
        summary={
          short
            ? `${draft.floor === "" ? "Floor ?" : floorLabel(parseNumber(draft.floor))} · ${draft.bedrooms} bed · ${draft.bathrooms} bath`
            : undefined
        }
        open={missing.has("floor") || missing.has("bathrooms") || problemSections.has("building")}
      >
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
            {missing.has("bathrooms") && <p className="mb-2 text-sm text-cocoa-soft">The ad doesn&apos;t say how many.</p>}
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

      <Section
        title="What does it have?"
        hint="Tap everything this flat has. Leave the rest untapped."
        summary={
          short ? (
            <>
              <p>
                <span className="font-bold text-cocoa">Has:</span> {has.length ? has.map((f) => f.label).join(", ") : "nothing listed"}
              </p>
              {confirm && confirm.notMentioned.length > 0 && (
                <p className="mt-1">
                  <span className="font-bold text-cocoa">Not in the ad, counted as no:</span>{" "}
                  {confirm.notMentioned.map(featureLabel).join(", ")}
                </p>
              )}
            </>
          ) : undefined
        }
      >
        <div className="flex flex-wrap gap-2" role="group" aria-label="Features this flat has">
          {FEATURES.map((feature) => {
            const on = draft.features[feature.id];
            return (
              <button
                key={feature.id}
                type="button"
                aria-pressed={on}
                onClick={() => update((d) => ({ features: { ...d.features, [feature.id]: !d.features[feature.id] } }))}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-bold transition active:scale-95",
                  on ? "border-sage bg-sage-soft text-sage-deep" : "border-line bg-white text-cocoa-soft hover:bg-cream-deep",
                )}
              >
                <span aria-hidden>{on ? "✓" : feature.emoji}</span>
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
          summary={
            short && draft.commutes.every((c) => c.minutes !== "") ? (
              <>
                Estimated:{" "}
                {anchors.map((a, i) => `${getPerson(a.person)!.name} ~${draft.commutes[i].minutes} min`).join(" · ")}
              </>
            ) : undefined
          }
          open={problemSections.has("around")}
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

      <Section
        title="Anything else?"
        summary={short ? draft.notes || "No notes." : undefined}
        open={problemSections.has("notes")}
      >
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
          ) : confirm ? (
            "Looks good, add this flat"
          ) : (
            "Add this flat"
          )}
        </Button>
      </div>
    </div>
  );
}
