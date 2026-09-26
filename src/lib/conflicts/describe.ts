import { getPerson, type PersonId } from "@/config/people";
import type { AnchorRef } from "./analyze";

/** Plain-language helpers shared by the conflict components. */

export const nameOf = (id: PersonId) => getPerson(id)?.name ?? id;

/** "Riya", "Riya and Meera", "Riya, Meera and Kavita" */
export function listNames(ids: PersonId[]): string {
  return listWords(ids.map(nameOf));
}

export function listWords(words: string[]): string {
  if (words.length <= 1) return words[0] ?? "";
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

/** “Office in Hinjewadi”, adding the area if the label doesn't already say it. */
export function placeName(anchor: AnchorRef): string {
  const { label, area } = anchor;
  return area && !label.toLowerCase().includes(area.toLowerCase()) ? `${label} (${area})` : label;
}
