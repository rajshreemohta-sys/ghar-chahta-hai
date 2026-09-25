import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { PersonId } from "@/config/people";
import { env } from "./env";

/**
 * After the right PIN, a person gets a signed, httpOnly cookie that
 * unlocks only HER preferences for a short while.
 */
const SESSION_HOURS = 2;

const cookieName = (person: PersonId) => `ghar_session_${person}`;

function sign(payload: string): string {
  return createHmac("sha256", env.sessionSecret()).update(payload).digest("hex");
}

export async function startSession(person: PersonId): Promise<void> {
  const expires = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  const payload = `${person}.${expires}`;
  (await cookies()).set(cookieName(person), `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS * 60 * 60,
  });
}

export async function endSession(person: PersonId): Promise<void> {
  (await cookies()).delete(cookieName(person));
}

export async function hasSession(person: PersonId): Promise<boolean> {
  const value = (await cookies()).get(cookieName(person))?.value;
  if (!value) return false;

  const [who, expires, signature] = value.split(".");
  if (who !== person || !expires || !signature) return false;
  if (Number(expires) < Date.now()) return false;

  const expected = Buffer.from(sign(`${who}.${expires}`), "hex");
  const actual = Buffer.from(signature, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
