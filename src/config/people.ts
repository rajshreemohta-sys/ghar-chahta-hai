import type { SignatureColor } from "./theme";

/**
 * The three friends. This is the single source of truth:
 * every page and component reads names, colours and avatars from here.
 *
 * To swap an avatar:
 *  - change `style` or `seed` to get a different DiceBear illustration, or
 *  - set `src` to a custom image (e.g. "/avatars/riya.svg" in /public).
 */
export type PersonId = "riya" | "meera" | "kavita";

export type AvatarStyle = "notionists" | "lorelei" | "adventurer" | "micah";

export interface AvatarConfig {
  style: AvatarStyle;
  seed: string;
  /** Optional custom image path; overrides the DiceBear illustration. */
  src?: string;
}

export interface Person {
  id: PersonId;
  name: string;
  color: SignatureColor;
  avatar: AvatarConfig;
}

export const people: Person[] = [
  {
    id: "riya",
    name: "Riya",
    color: "terracotta",
    avatar: { style: "notionists", seed: "Riya-3" },
  },
  {
    id: "meera",
    name: "Meera",
    color: "sage",
    avatar: { style: "notionists", seed: "Meera-ghar" },
  },
  {
    id: "kavita",
    name: "Kavita",
    color: "mustard",
    avatar: { style: "notionists", seed: "Kavita-ghar" },
  },
];

export const PERSON_IDS = people.map((p) => p.id) as [PersonId, ...PersonId[]];

export function getPerson(id: string): Person | undefined {
  return people.find((p) => p.id === id);
}
