import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Avatar, ButtonLink, Card, Notice } from "@/components/ui";
import { people } from "@/config/people";
import { colorClasses } from "@/config/theme";
import { cn } from "@/lib/cn";
import type { PersonStatus } from "@/lib/preferences/types";
import { getStatuses } from "@/lib/server/preferences";

export const metadata: Metadata = { title: "Who's done · ghar chahta hai" };

async function loadStatuses(): Promise<PersonStatus[] | null> {
  try {
    return await getStatuses();
  } catch {
    return null;
  }
}

/** Shows who has finished. Answers never leave the server here, only done / not yet. */
export default async function StatusPage() {
  await connection(); // always fresh, never cached at build time
  const statuses = await loadStatuses();
  const doneCount = statuses?.filter((s) => s.done).length ?? 0;

  return (
    <main className="mx-auto max-w-xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-center font-display text-3xl font-semibold">Who&apos;s done?</h1>
      <p className="mt-2 text-center text-cocoa-soft">
        Everyone&apos;s answers stay private. You&apos;ll only see who has finished.
      </p>

      {statuses === null ? (
        <Notice tone="error" className="mt-8">
          We couldn&apos;t check just now. Please refresh in a moment.
        </Notice>
      ) : (
        <>
          <ul className="mt-8 flex flex-col gap-3">
            {people.map((person) => {
              const done = statuses.find((s) => s.person === person.id)?.done ?? false;
              const color = colorClasses[person.color];
              return (
                <li key={person.id}>
                  <Link href={`/me/${person.id}`} className="block rounded-card transition hover:-translate-y-0.5">
                    <Card tone={done ? person.color : "plain"} className="flex items-center gap-4 p-4">
                      <Avatar person={person} size="md" />
                      <span className="flex-1 font-display text-xl font-semibold">{person.name}</span>
                      <span
                        className={cn(
                          "rounded-full px-3 py-1.5 text-sm font-bold",
                          done ? color.solid : "bg-cream-deep text-cocoa-soft",
                        )}
                      >
                        {done ? "Done ✓" : "Not yet"}
                      </span>
                    </Card>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-6 text-center text-cocoa-soft">
            {doneCount === people.length
              ? "All three are in! 🎉 Next up: checking for any clashes."
              : `${doneCount} of ${people.length} done. We'll wait for everyone before comparing anything.`}
          </p>
          {doneCount === people.length && (
            <div className="mt-4 flex justify-center">
              <ButtonLink href="/conflicts" color="sage">
                Run the conflict check →
              </ButtonLink>
            </div>
          )}
        </>
      )}

      <div className="mt-8 flex justify-center">
        <ButtonLink href="/" variant="secondary">
          ← Back home
        </ButtonLink>
      </div>
    </main>
  );
}
