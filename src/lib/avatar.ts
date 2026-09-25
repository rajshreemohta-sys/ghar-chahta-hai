import { createAvatar, type Style } from "@dicebear/core";
import { adventurer, lorelei, micah, notionists } from "@dicebear/collection";
import type { AvatarStyle, Person } from "@/config/people";
import { colorClasses } from "@/config/theme";

// Each style has its own option types; we only pass shared options, so treat them uniformly.
const styles = { notionists, lorelei, adventurer, micah } as unknown as Record<AvatarStyle, Style<object>>;

/** Returns an image src for a person's avatar (custom file or generated SVG). */
export function getAvatarSrc(person: Person): string {
  if (person.avatar.src) return person.avatar.src;

  const style = styles[person.avatar.style];
  return createAvatar(style, {
    seed: person.avatar.seed,
    backgroundColor: [colorClasses[person.color].softHex.replace("#", "")],
  }).toDataUri();
}
