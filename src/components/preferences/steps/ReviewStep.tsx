"use client";

import { Notice } from "@/components/ui";
import { toPreferences, type Draft } from "@/lib/preferences/draft";
import { PreferenceSummary, type SummarySection } from "../PreferenceSummary";
import { StepHeading } from "../StepHeading";

interface Props {
  draft: Draft;
  onEdit: (section: SummarySection) => void;
}

export function ReviewStep({ draft, onEdit }: Props) {
  return (
    <div>
      <StepHeading title="Here's what you told us" hint="Take a look before saving. You can come back and change this anytime." />

      <Notice tone="warning" className="mb-4">
        Must-haves are dealbreakers. Any ghar missing one will be ruled out, so only mark what you truly can&apos;t live without.
      </Notice>

      <PreferenceSummary preferences={toPreferences(draft)} onEdit={onEdit} />
    </div>
  );
}
