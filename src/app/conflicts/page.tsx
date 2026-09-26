import type { Metadata } from "next";
import { connection } from "next/server";
import { ClosestOptions } from "@/components/conflicts/ClosestOptions";
import { ConflictCard } from "@/components/conflicts/ConflictCard";
import { GroupNeeds } from "@/components/conflicts/GroupNeeds";
import { HeadsUps } from "@/components/conflicts/HeadsUps";
import { Avatar, ButtonLink, Card, Notice } from "@/components/ui";
import { getPerson } from "@/config/people";
import { analyzeConflicts } from "@/lib/conflicts/analyze";
import { listNames } from "@/lib/conflicts/describe";
import { getGroupIfComplete, type GroupResult } from "@/lib/server/preferences";

export const metadata: Metadata = { title: "Conflict check · ghar chahta hai" };

async function load(): Promise<GroupResult | null> {
  try {
    return await getGroupIfComplete();
  } catch {
    return null;
  }
}

/**
 * The conflict check. Runs on the server; nobody's answers are shared until
 * all three have submitted, and then only what's needed to explain a clash.
 */
export default async function ConflictsPage() {
  await connection(); // always fresh
  const result = await load();

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-10 px-4 pb-16 pt-10 sm:px-6 sm:pt-16">
      <header className="text-center">
        <p className="text-4xl" aria-hidden>
          🔍
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">Before you start looking</h1>
        <p className="mx-auto mt-3 max-w-lg leading-relaxed text-cocoa-soft">
          Let&apos;s check whether everything the three of you need can be true at the same time, so no flat falls apart
          later over a surprise dealbreaker.
        </p>
      </header>

      {result === null ? (
        <Notice tone="error">We couldn&apos;t run the check just now. Please refresh in a moment.</Notice>
      ) : !result.complete ? (
        <Waiting waitingFor={result.waitingFor} />
      ) : (
        <Report group={result.group} />
      )}

      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink href="/status" variant="secondary">
          See who&apos;s done
        </ButtonLink>
        <ButtonLink href="/" variant="ghost">
          ← Home
        </ButtonLink>
      </div>
    </main>
  );
}

function Waiting({ waitingFor }: { waitingFor: Parameters<typeof listNames>[0] }) {
  return (
    <Card className="flex flex-col items-center text-center">
      <div className="flex -space-x-3">
        {waitingFor.map((id) => (
          <Avatar key={id} person={getPerson(id)!} size="md" />
        ))}
      </div>
      <p className="mt-4 font-display text-xl font-semibold">Waiting for {listNames(waitingFor)}</p>
      <p className="mt-2 max-w-sm text-cocoa-soft">
        The check runs once all three of you have shared your answers. Until then, everyone&apos;s answers stay private.
      </p>
    </Card>
  );
}

function Report({ group }: { group: Parameters<typeof analyzeConflicts>[0] }) {
  const report = analyzeConflicts(group);
  const count = report.conflicts.length;

  return (
    <>
      {count === 0 ? (
        <Card tone="sage" className="text-center">
          <p className="text-3xl" aria-hidden>
            🎉
          </p>
          <p className="mt-2 font-display text-2xl font-semibold">Everything fits together</p>
          <p className="mt-2 text-cocoa-soft">
            No clashes between the three of you. Every flat you add will be checked against the list below.
          </p>
        </Card>
      ) : (
        <section aria-labelledby="clashes" className="flex flex-col gap-4">
          <div className="rounded-card bg-terracotta-soft p-5 text-center">
            <p id="clashes" className="font-display text-2xl font-semibold">
              {count === 1 ? "One thing can't all be true at once" : `${count} things can't all be true at once`}
            </p>
            <p className="mt-2 text-cocoa-soft">
              Nobody&apos;s wrong here. It&apos;s just easier to talk it through now than after someone&apos;s fallen for a flat.
            </p>
          </div>
          {report.conflicts.map((conflict, i) => (
            <ConflictCard key={i} conflict={conflict} needs={report.groupNeeds} />
          ))}
        </section>
      )}

      <ClosestOptions options={report.closestOptions} />
      <HeadsUps items={report.headsUps} />
      <GroupNeeds needs={report.groupNeeds} workableAreas={report.workableAreas} />

      <p className="text-center text-sm text-cocoa-soft">
        Travel times are rough estimates from each area&apos;s location, not live traffic. If anyone changes her answers,
        this check updates straight away.
      </p>
    </>
  );
}
