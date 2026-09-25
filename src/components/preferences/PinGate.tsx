"use client";

import { useState, type FormEvent } from "react";
import type { Person } from "@/config/people";
import { Button, Spinner } from "@/components/ui";
import { preferencesApi } from "@/lib/preferences/api";
import { PinInput } from "./PinInput";

interface Props {
  person: Person;
  onUnlocked: () => void;
  message?: string;
}

export function PinGate({ person, onUnlocked, message }: Props) {
  const [pin, setPin] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (checking) return;
    if (pin.length !== 4) {
      setError("Your PIN is 4 digits.");
      return;
    }
    setChecking(true);
    setError(null);
    const result = await preferencesApi.unlock(person.id, pin);
    setChecking(false);
    if (result.ok) onUnlocked();
    else {
      setError(result.error);
      setPin("");
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col items-center py-6 text-center">
      <p className="text-4xl" aria-hidden>
        🔒
      </p>
      <h2 className="mt-3 font-display text-2xl font-semibold">Welcome back, {person.name}</h2>
      <p className="mt-2 max-w-sm leading-relaxed text-cocoa-soft">
        {message ?? "Your answers are saved and private. Enter your PIN to see or edit them."}
      </p>
      <div className="mt-6">
        <PinInput id="unlock-pin" label="Your 4-digit PIN" value={pin} onChange={setPin} invalid={!!error} autoFocus />
      </div>
      {error && (
        <p role="alert" className="mt-3 max-w-sm text-sm font-semibold text-terracotta-deep">
          {error}
        </p>
      )}
      <Button type="submit" color={person.color} className="mt-6" disabled={checking} aria-busy={checking}>
        {checking ? (
          <>
            <Spinner className="size-4" /> Checking…
          </>
        ) : (
          "Unlock my answers"
        )}
      </Button>
      <p className="mt-6 max-w-xs text-xs text-cocoa-soft">Not {person.name}? Head back home and tap your own avatar.</p>
    </form>
  );
}
