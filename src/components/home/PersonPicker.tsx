import Link from "next/link";
import { Avatar, ButtonLink } from "@/components/ui";
import { people } from "@/config/people";
import { colorClasses } from "@/config/theme";
import { cn } from "@/lib/cn";

export function PersonPicker() {
  return (
    <section aria-labelledby="who-are-you">
      <h2 id="who-are-you" className="mb-1 text-center font-display text-2xl font-semibold">
        Who&apos;s here?
      </h2>
      <p className="mb-6 text-center text-cocoa-soft">Tap yourself to get started.</p>
      <ul className="grid grid-cols-3 gap-3 sm:gap-5">
        {people.map((person) => {
          const color = colorClasses[person.color];
          return (
            <li key={person.id}>
              <Link
                href={`/me/${person.id}`}
                className={cn(
                  "group flex h-full flex-col items-center rounded-card border border-transparent px-2 py-5 shadow-soft",
                  "transition duration-200 hover:-translate-y-1 hover:shadow-lift active:scale-[0.98]",
                  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
                  color.soft,
                  color.ring,
                )}
              >
                <Avatar person={person} size="lg" className="size-20 sm:size-24" />
                <span className="mt-4 font-display text-lg font-semibold sm:text-xl">{person.name}</span>
                <span
                  className={cn(
                    "mt-3 rounded-full px-3 py-1.5 text-xs font-bold sm:px-4 sm:text-sm",
                    color.solid,
                  )}
                >
                  I&apos;m {person.name}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-5 flex flex-wrap justify-center gap-1">
        <ButtonLink href="/status" variant="ghost" className="text-sm">
          See who&apos;s done →
        </ButtonLink>
        <ButtonLink href="/conflicts" variant="ghost" className="text-sm">
          Conflict check →
        </ButtonLink>
        <ButtonLink href="/listings" variant="ghost" className="text-sm">
          Flats →
        </ButtonLink>
        <ButtonLink href="/review" variant="ghost" className="text-sm">
          Review →
        </ButtonLink>
        <ButtonLink href="/shortlist" variant="ghost" className="text-sm">
          Shortlist →
        </ButtonLink>
      </div>
    </section>
  );
}
