"use client";

import { useCallback, useEffect, useState } from "react";
import type { Person } from "@/config/people";
import { Button, ButtonLink, Notice, Spinner } from "@/components/ui";
import { preferencesApi } from "@/lib/preferences/api";
import { draftFrom, emptyDraft } from "@/lib/preferences/draft";
import type { Preferences } from "@/lib/preferences/schema";
import { PreferenceForm } from "./PreferenceForm";
import { PreferenceSummary } from "./PreferenceSummary";

type View =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "new" }
  | { kind: "saved"; preferences: Preferences; justSaved: boolean }
  | { kind: "editing"; preferences: Preferences };

/** Her empty form the first time; after that, her saved answers with an Edit button. */
export function PreferenceFlow({ person }: { person: Person }) {
  const [view, setView] = useState<View>({ kind: "loading" });

  const load = useCallback(async () => {
    setView({ kind: "loading" });
    const result = await preferencesApi.load(person.id);
    if (!result.ok) return setView({ kind: "error", message: result.error });
    if (result.data.state === "new") setView({ kind: "new" });
    else setView({ kind: "saved", preferences: result.data.preferences, justSaved: false });
  }, [person.id]);

  useEffect(() => {
    // Fetching on mount is the point of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  switch (view.kind) {
    case "loading":
      return (
        <div className="flex flex-col items-center gap-3 py-20 text-cocoa-soft">
          <Spinner />
          <p>Opening your wishlist…</p>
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

    case "new":
      return (
        <PreferenceForm
          person={person}
          initial={emptyDraft}
          mode="new"
          onSaved={(saved) => setView({ kind: "saved", preferences: saved.preferences, justSaved: true })}
        />
      );

    case "editing":
      return (
        <PreferenceForm
          person={person}
          initial={draftFrom(view.preferences)}
          mode="edit"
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
              {view.justSaved ? `All saved, ${person.name}!` : `${person.name}'s answers`}
            </h2>
            <p className="mt-2 text-cocoa-soft">
              {view.justSaved ? "Thank you! Every flat will be checked against this." : "Change anything, anytime."}
            </p>
          </div>
          <PreferenceSummary preferences={view.preferences} />
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button type="button" color={person.color} onClick={() => setView({ kind: "editing", preferences: view.preferences })}>
              Edit answers
            </Button>
            <ButtonLink href="/status" variant="secondary">
              See who&apos;s done
            </ButtonLink>
          </div>
        </div>
      );
  }
}
