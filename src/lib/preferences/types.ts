import type { PersonId } from "@/config/people";
import type { Preferences } from "./schema";

/** What the browser may learn about anyone: only whether they've finished. */
export interface PersonStatus {
  person: PersonId;
  done: boolean;
}

/** Response of GET /api/preferences/[person] */
export type OwnPreferencesResponse =
  | { state: "new" }
  | { state: "locked" }
  | { state: "unlocked"; preferences: Preferences; submittedAt: string; updatedAt: string };

export interface ApiError {
  error: string;
}
