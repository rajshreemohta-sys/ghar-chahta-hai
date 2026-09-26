import type { PersonId } from "@/config/people";
import type { Preferences } from "./schema";

/** Whether someone has filled in her preferences yet. */
export interface PersonStatus {
  person: PersonId;
  done: boolean;
}

/** Response of GET / PUT /api/preferences/[person] */
export type PreferencesResponse =
  | { state: "new" }
  | { state: "saved"; preferences: Preferences; submittedAt: string; updatedAt: string };

export interface ApiError {
  error: string;
}
