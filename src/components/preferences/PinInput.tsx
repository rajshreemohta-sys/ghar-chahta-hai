"use client";

import { cn } from "@/lib/cn";

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  autoFocus?: boolean;
}

/** A single 4-digit numeric field, masked like a phone PIN. */
export function PinInput({ id, label, value, onChange, invalid, autoFocus }: Props) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-cocoa-soft">
        {label}
      </label>
      <input
        id={id}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        pattern="\d{4}"
        maxLength={4}
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 4))}
        aria-invalid={invalid}
        placeholder="••••"
        className={cn(
          "mt-1 w-40 rounded-2xl border-2 bg-white px-4 py-3 text-center text-2xl font-bold tracking-[0.6em] outline-none",
          invalid ? "border-terracotta" : "border-line focus:border-cocoa-soft",
        )}
      />
    </div>
  );
}
