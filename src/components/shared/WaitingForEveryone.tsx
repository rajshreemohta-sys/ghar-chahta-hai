import { Avatar, Card } from "@/components/ui";
import { getPerson, type PersonId } from "@/config/people";
import { listNames } from "@/lib/conflicts/describe";

/** Shown wherever something needs all three friends' answers first. */
export function WaitingForEveryone({ waitingFor, children }: { waitingFor: PersonId[]; children: React.ReactNode }) {
  return (
    <Card className="flex flex-col items-center text-center">
      <div className="flex -space-x-3">
        {waitingFor.map((id) => (
          <Avatar key={id} person={getPerson(id)!} size="md" />
        ))}
      </div>
      <p className="mt-4 font-display text-xl font-semibold">Waiting for {listNames(waitingFor)}</p>
      <p className="mt-2 max-w-sm text-cocoa-soft">{children}</p>
    </Card>
  );
}
