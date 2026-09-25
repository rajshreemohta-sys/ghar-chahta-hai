import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type CardTone = "plain" | "terracotta" | "sage" | "mustard";

const tones: Record<CardTone, string> = {
  plain: "bg-white/80 border-line",
  terracotta: "bg-terracotta-soft border-terracotta/20",
  sage: "bg-sage-soft border-sage/20",
  mustard: "bg-mustard-soft border-mustard/25",
};

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: CardTone;
}

/** Soft rounded surface used for every grouped piece of content. */
export function Card({ tone = "plain", className, ...props }: CardProps) {
  return (
    <div
      className={cn("rounded-card border p-6 shadow-soft", tones[tone], className)}
      {...props}
    />
  );
}
