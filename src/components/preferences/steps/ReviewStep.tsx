"use client";

import { Notice } from "@/components/ui";
import { toPreferences, type Draft } from "@/lib/preferences/draft";
import { PinInput } from "../PinInput";
import { PreferenceSummary, type SummarySection } from "../PreferenceSummary";
import { StepHeading } from "../StepHeading";

interface Props {
  draft: Draft;
  isNew: boolean;
  pin: string;
  pinConfirm: string;
  onPinChange: (pin: string) => void;
  onPinConfirmChange: (pin: string) => void;
  pinError: string | null;
  onEdit: (section: SummarySection) => void;
}

export function ReviewStep({ draft, isNew, pin, pinConfirm, onPinChange, onPinConfirmChange, pinError, onEdit }: Props) {
  return (
    <div>
      <StepHeading title="Here's what you told us" hint="Take a look before saving. You can come back and change this anytime." />

      <Notice tone="warning" className="mb-4">
        Must-haves are dealbreakers. Any ghar missing one will be ruled out, so only mark what you truly can&apos;t live without.
      </Notice>

      <PreferenceSummary preferences={toPreferences(draft)} onEdit={onEdit} />

      {isNew && (
        <section className="mt-6 rounded-2xl border border-line bg-white p-4">
          <h3 className="font-bold">Set a 4-digit PIN 🔒</h3>
          <p className="mt-1 text-sm leading-relaxed text-cocoa-soft">
            You&apos;ll need it to edit your answers later, so no one else can change them. Pick something you&apos;ll remember.
          </p>
          <div className="mt-4 flex flex-wrap gap-4">
            <PinInput id="pin" label="PIN" value={pin} onChange={onPinChange} invalid={!!pinError} />
            <PinInput id="pin-confirm" label="Type it again" value={pinConfirm} onChange={onPinConfirmChange} invalid={!!pinError} />
          </div>
          {pinError && (
            <p role="alert" className="mt-2 text-sm font-semibold text-terracotta-deep">
              {pinError}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
