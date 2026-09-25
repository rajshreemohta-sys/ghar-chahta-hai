import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "info" | "warning" | "error";

const tones: Record<Tone, string> = {
  info: "bg-cream-deep border-line text-cocoa",
  warning: "bg-mustard-soft border-mustard/40 text-cocoa",
  error: "bg-terracotta-soft border-terracotta/30 text-cocoa",
};

const icons: Record<Tone, string> = { info: "💡", warning: "🤔", error: "🙈" };

/** A gentle message box for tips, soft warnings and friendly errors. */
export function Notice({ tone = "info", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cn("flex gap-3 rounded-2xl border px-4 py-3 text-[0.95rem] leading-relaxed", tones[tone], className)}
    >
      <span aria-hidden>{icons[tone]}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
