import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps } from "react";
import type { SignatureColor } from "@/config/theme";
import { colorClasses } from "@/config/theme";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost";

interface StyleProps {
  variant?: Variant;
  /** Tint a primary button in a friend's signature colour. */
  color?: SignatureColor;
  fullWidth?: boolean;
}

const base =
  "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-bold " +
  "transition duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-offset-2 " +
  "focus-visible:ring-offset-cream active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none";

const variants: Record<Variant, string> = {
  primary: "bg-cocoa text-cream hover:bg-cocoa/90 focus-visible:ring-cocoa/30",
  secondary: "bg-white text-cocoa border border-line hover:bg-cream-deep focus-visible:ring-line",
  ghost: "text-cocoa-soft hover:text-cocoa hover:bg-cream-deep focus-visible:ring-line",
};

function buttonClasses({ variant = "primary", color, fullWidth }: StyleProps) {
  const colorful = variant === "primary" && color;
  return cn(
    base,
    colorful ? cn(colorClasses[color].solid, "focus-visible:ring-cocoa/20") : variants[variant],
    fullWidth && "w-full",
  );
}

type ButtonProps = StyleProps & ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({ variant, color, fullWidth, className, ...props }: ButtonProps) {
  return <button className={cn(buttonClasses({ variant, color, fullWidth }), className)} {...props} />;
}

type ButtonLinkProps = StyleProps & ComponentProps<typeof Link>;

/** Same look as Button, but navigates. */
export function ButtonLink({ variant, color, fullWidth, className, ...props }: ButtonLinkProps) {
  return <Link className={cn(buttonClasses({ variant, color, fullWidth }), className)} {...props} />;
}
