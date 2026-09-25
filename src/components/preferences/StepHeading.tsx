import type { ReactNode } from "react";

export function StepHeading({ title, hint }: { title: string; hint?: ReactNode }) {
  return (
    <div className="mb-6">
      <h2 className="font-display text-2xl font-semibold leading-snug sm:text-3xl">{title}</h2>
      {hint && <p className="mt-2 leading-relaxed text-cocoa-soft">{hint}</p>}
    </div>
  );
}
