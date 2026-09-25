/**
 * Maps each signature colour to static Tailwind classes.
 * Tailwind only ships classes it can see written out in full,
 * so every variant is listed here rather than built from strings.
 */
export type SignatureColor = "terracotta" | "sage" | "mustard";

export interface ColorClasses {
  /** Solid fill, e.g. buttons and badges */
  solid: string;
  /** Pale tint for card backgrounds */
  soft: string;
  /** Text in the signature colour */
  text: string;
  /** Ring used around avatars and focus states */
  ring: string;
  /** Plain fill with no hover, e.g. progress bars */
  fill: string;
  /** Border in the signature colour */
  border: string;
  /** Border that appears when a field inside is focused */
  focusBorder: string;
  /** Hex value for places that need a raw colour (e.g. avatar backgrounds) */
  hex: string;
  softHex: string;
}

export const colorClasses: Record<SignatureColor, ColorClasses> = {
  terracotta: {
    solid: "bg-terracotta text-white hover:bg-terracotta-deep",
    soft: "bg-terracotta-soft",
    text: "text-terracotta-deep",
    ring: "ring-terracotta",
    fill: "bg-terracotta",
    border: "border-terracotta",
    focusBorder: "focus-within:border-terracotta",
    hex: "#c8664a",
    softHex: "#f6ddd3",
  },
  sage: {
    solid: "bg-sage text-white hover:bg-sage-deep",
    soft: "bg-sage-soft",
    text: "text-sage-deep",
    ring: "ring-sage",
    fill: "bg-sage",
    border: "border-sage",
    focusBorder: "focus-within:border-sage",
    hex: "#7e9c7f",
    softHex: "#dde8db",
  },
  mustard: {
    solid: "bg-mustard text-cocoa hover:bg-mustard-deep hover:text-white",
    soft: "bg-mustard-soft",
    text: "text-mustard-deep",
    ring: "ring-mustard",
    fill: "bg-mustard",
    border: "border-mustard",
    focusBorder: "focus-within:border-mustard",
    hex: "#d9a640",
    softHex: "#f7e7bf",
  },
};
