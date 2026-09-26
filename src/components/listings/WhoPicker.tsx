"use client";

import { Avatar } from "@/components/ui";
import { people, type PersonId } from "@/config/people";
import { colorClasses } from "@/config/theme";
import { cn } from "@/lib/cn";

/** Pick which of the three friends is adding a flat. */
export function WhoPicker({ value, onChange }: { value: PersonId | null; onChange: (id: PersonId) => void }) {
  return (
    <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Who's adding this flat?">
      {people.map((person) => {
        const active = value === person.id;
        const color = colorClasses[person.color];
        return (
          <button
            key={person.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(person.id)}
            className={cn(
              "flex flex-col items-center gap-2 rounded-2xl border-2 px-2 py-3 font-bold transition",
              active ? cn(color.soft, color.border) : "border-transparent bg-cream-deep/60 hover:bg-cream-deep",
            )}
          >
            <Avatar person={person} size="sm" />
            {person.name}
          </button>
        );
      })}
    </div>
  );
}
