import { getPerson, type PersonId } from "@/config/people";
import { colorClasses } from "@/config/theme";
import { cn } from "@/lib/cn";
import { Avatar } from "./Avatar";

/** A small avatar + name pill, in her signature colour. */
export function PersonChip({ id, className }: { id: PersonId; className?: string }) {
  const person = getPerson(id)!;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full py-0.5 pl-1 pr-2.5 text-sm font-bold text-cocoa align-middle",
        colorClasses[person.color].soft,
        className,
      )}
    >
      <Avatar person={person} size="xs" />
      {person.name}
    </span>
  );
}
