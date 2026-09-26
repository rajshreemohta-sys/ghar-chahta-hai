"use client";

import { useState } from "react";
import type { Person } from "@/config/people";
import { Button, Notice, Spinner } from "@/components/ui";
import { preferencesApi } from "@/lib/preferences/api";
import { countMustHaves, toPreferences, tooManyMustHaves, validateStep, type Draft, type DraftPatch } from "@/lib/preferences/draft";
import { preferencesSchema } from "@/lib/preferences/schema";
import type { PreferencesResponse } from "@/lib/preferences/types";
import type { SummarySection } from "./PreferenceSummary";
import { ProgressSteps } from "./ProgressSteps";
import { AnchorsStep } from "./steps/AnchorsStep";
import { AreasStep } from "./steps/AreasStep";
import { BudgetStep } from "./steps/BudgetStep";
import { FlatStep } from "./steps/FlatStep";
import { ReviewStep } from "./steps/ReviewStep";

const STEPS = ["budget", "areas", "anchors", "flat", "review"] as const;
type Step = (typeof STEPS)[number];
const LABELS = ["Budget", "Areas", "Places", "The flat", "Review"];

type Saved = Extract<PreferencesResponse, { state: "saved" }>;

interface Props {
  person: Person;
  initial: Draft;
  mode: "new" | "edit";
  onSaved: (saved: Saved) => void;
  onCancel?: () => void;
}

export function PreferenceForm({ person, initial, mode, onSaved, onCancel }: Props) {
  const [stepIndex, setStepIndex] = useState(0);
  const [draft, setDraft] = useState<Draft>(initial);
  // Errors only appear once she's tried to move on from a step.
  const [tried, setTried] = useState<Partial<Record<Step, boolean>>>({});
  // How many must-haves she had when she said "Yes, I'm sure". Adding more asks again.
  const [confirmedMustHaves, setConfirmedMustHaves] = useState(0);
  const [warningRequested, setWarningRequested] = useState(false);
  const [returnToReview, setReturnToReview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const step = STEPS[stepIndex];
  const isNew = mode === "new";

  function update(patch: DraftPatch) {
    setDraft((d) => ({ ...d, ...(typeof patch === "function" ? patch(d) : patch) }));
    setSubmitError(null);
  }

  const mustHavesNeedConfirming = tooManyMustHaves(draft) && countMustHaves(draft) > confirmedMustHaves;
  const showMustHaveWarning = warningRequested && mustHavesNeedConfirming;

  function goTo(index: number) {
    setStepIndex(index);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const errors = {
    budget: tried.budget ? validateStep.budget(draft) : null,
    areas: tried.areas ? validateStep.areas(draft) : null,
    anchors: tried.anchors ? validateStep.anchors(draft) : [],
    flat: tried.flat ? validateStep.flat(draft) : null,
  };


  function stepIsValid(s: Step): boolean {
    switch (s) {
      case "budget":
        return !validateStep.budget(draft);
      case "areas":
        return !validateStep.areas(draft);
      case "anchors":
        return validateStep.anchors(draft).every((e) => !e);
      case "flat":
        return !validateStep.flat(draft);
      case "review":
        return true;
    }
  }

  function next() {
    setTried((t) => ({ ...t, [step]: true }));
    if (!stepIsValid(step)) return;

    if (step === "flat" && mustHavesNeedConfirming) {
      setWarningRequested(true);
      return;
    }
    if (returnToReview) {
      setReturnToReview(false);
      goTo(STEPS.indexOf("review"));
      return;
    }
    goTo(stepIndex + 1);
  }

  function editSection(section: SummarySection) {
    setReturnToReview(true);
    goTo(STEPS.indexOf(section));
  }

  async function submit() {
    if (saving) return;
    setTried((t) => ({ ...t, review: true }));

    // Re-check every step so nothing slips through after jumping around.
    const firstBad = STEPS.findIndex((s) => !stepIsValid(s));
    if (firstBad !== -1 && STEPS[firstBad] !== "review") {
      setTried({ budget: true, areas: true, anchors: true, flat: true, review: true });
      goTo(firstBad);
      return;
    }

    const parsed = preferencesSchema.safeParse(toPreferences(draft));
    if (!parsed.success) {
      setSubmitError(validateStep.all(draft));
      return;
    }

    setSaving(true);
    setSubmitError(null);
    const result = await preferencesApi.save(person.id, parsed.data);
    setSaving(false);

    if (result.ok && result.data.state === "saved") {
      onSaved(result.data);
      return;
    }
    setSubmitError(result.ok ? "Something went wrong on our side. Please try again." : result.error);
  }

  return (
    <div className="flex flex-col">
      <ProgressSteps person={person} labels={LABELS} current={stepIndex} />

      <div className="mt-8 min-h-[50vh]">
        {step === "budget" && <BudgetStep person={person} draft={draft} onChange={update} error={errors.budget} />}
        {step === "areas" && <AreasStep person={person} draft={draft} onChange={update} error={errors.areas} />}
        {step === "anchors" && <AnchorsStep person={person} draft={draft} onChange={update} errors={errors.anchors} />}
        {step === "flat" && (
          <FlatStep
            person={person}
            draft={draft}
            onChange={update}
            error={errors.flat}
            showMustHaveWarning={showMustHaveWarning}
            onConfirmMustHaves={() => {
              setConfirmedMustHaves(countMustHaves(draft));
              setWarningRequested(false);
              goTo(returnToReview ? STEPS.indexOf("review") : stepIndex + 1);
              setReturnToReview(false);
            }}
          />
        )}
        {step === "review" && (
          <ReviewStep draft={draft} onEdit={editSection} />
        )}
        {submitError && (
          <Notice tone="error" className="mt-5">
            {submitError}
          </Notice>
        )}
      </div>

      <div className="sticky bottom-0 -mx-4 mt-8 bg-gradient-to-t from-cream via-cream to-cream/0 px-4 pb-5 pt-6 sm:-mx-6 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          {stepIndex > 0 ? (
            <Button type="button" variant="ghost" onClick={() => goTo(stepIndex - 1)} disabled={saving}>
              ← Back
            </Button>
          ) : onCancel ? (
            <Button type="button" variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
          ) : (
            <span />
          )}

          {step === "review" ? (
            <Button type="button" color={person.color} onClick={submit} disabled={saving} aria-busy={saving}>
              {saving ? (
                <>
                  <Spinner className="size-4" /> Saving…
                </>
              ) : isNew ? (
                "Save my answers"
              ) : (
                "Save changes"
              )}
            </Button>
          ) : (
            <Button type="button" color={person.color} onClick={next}>
              {returnToReview ? "Back to review" : "Next →"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
