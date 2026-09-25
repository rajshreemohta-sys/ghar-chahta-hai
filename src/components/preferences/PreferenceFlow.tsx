"use client";

import { useCallback, useEffect, useState } from "react";
import type { Person } from "@/config/people";
import { Button, ButtonLink, Notice, Spinner } from "@/components/ui";
import { preferencesApi } from "@/lib/preferences/api";
import { draftFrom, emptyDraft } from "@/lib/preferences/draft";
import type { Preferences } from "@/lib/preferences/schema";
import { PinGate } from "./PinGate";
import { PreferenceForm } from "./PreferenceForm";
import { PreferenceSummary } from "./PreferenceSummary";

type View =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "new" }
  | { kind: "locked"; message?: string }
  | { kind: "saved"; preferences: Preferences; justSaved: boolean }
  | { kind: "editing"; preferences: Preferences };

/** Decides what she sees: her empty form, the PIN screen, or her saved answers. */
export function PreferenceFlow({ person }: { person: Person }) {
  const [view, setView] = useState<View>({ kind: "loading" });
  const [locking, setLocking] = useState(false);

  const load = useCallback(async () => {
    setView({ kind: "loading" });
    const result = await preferencesApi.load(person.id);
    if (!result.ok) return setView({ kind: "error", message: result.error });
    const data = result.data;
    if (data.state === "new") setView({ kind: "new" });
    else if (data.state === "locked") setView({ kind: "locked" });
    else setView({ kind: "saved", preferences: data.preferences, justSaved: false });
  }, [person.id]);

  useEffect(() => {
    // Fetching on mount is the point of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function lock() {
    setLocking(true);
    await preferencesApi.lock(person.id);
    setLocking(false);
    setView({ kind: "locked", message: "Locked. Your answers are safe. Enter your PIN whenever you want to edit them." });
  }

  const needsPin = () =>
    setView({ kind: "locked", message: "For your privacy, please enter your PIN again before saving." });

  switch (view.kind) {
    case "loading":
      return (
        <div className="flex flex-col items-center gap-3 py-20 text-cocoa-soft">
          <Spinner />
          <p>Opening your space…</p>
        </div>
      );

    case "error":
      return (
        <div className="py-10">
          <Notice tone="error">
            <p>{view.message}</p>
            <Button type="button" variant="secondary" className="mt-3 px-4 py-2 text-sm" onClick={load}>
              Try again
            </Button>
          </Notice>
        </div>
      );

    case "locked":
      return <PinGate person={person} message={view.message} onUnlocked={load} />;

    case "new":
      return (
        <PreferenceForm
          person={person}
          initial={emptyDraft}
          mode="new"
          onNeedsPin={() => setView({ kind: "locked", message: "Looks like answers were already saved for you. Enter the PIN to edit them." })}
          onSaved={(saved) => setView({ kind: "saved", preferences: saved.preferences, justSaved: true })}
        />
      );

    case "editing":
      return (
        <PreferenceForm
          person={person}
          initial={draftFrom(view.preferences)}
          mode="edit"
          onNeedsPin={needsPin}
          onCancel={() => setView({ kind: "saved", preferences: view.preferences, justSaved: false })}
          onSaved={(saved) => setView({ kind: "saved", preferences: saved.preferences, justSaved: true })}
        />
      );

    case "saved":
      return (
        <div>
          <div className="mb-6 text-center">
            <p className="text-4xl" aria-hidden>
              {view.justSaved ? "🎉" : "🏡"}
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold">
              {view.justSaved ? `All saved, ${person.name}!` : `Your answers, ${person.name}`}
            </h2>
            <p className="mt-2 text-cocoa-soft">
              {view.justSaved
                ? "Thank you. The others can't see any of this, only that you're done."
                : "Only you can see these. Change anything, anytime."}
            </p>
          </div>
          <PreferenceSummary preferences={view.preferences} />
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button type="button" color={person.color} onClick={() => setView({ kind: "editing", preferences: view.preferences })}>
              Edit my answers
            </Button>
            <ButtonLink href="/status" variant="secondary">
              See who&apos;s done
            </ButtonLink>
            <Button type="button" variant="ghost" onClick={lock} disabled={locking}>
              {locking ? "Locking…" : "🔒 Lock"}
            </Button>
          </div>
        </div>
      );
  }
}
