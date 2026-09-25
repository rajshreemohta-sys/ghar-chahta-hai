import { Avatar } from "@/components/ui";
import { people } from "@/config/people";

export function Hero() {
  return (
    <section className="flex flex-col items-center text-center">
      <div className="mb-6 flex -space-x-3" aria-hidden>
        {people.map((person) => (
          <Avatar key={person.id} person={person} size="md" />
        ))}
      </div>
      <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-terracotta-deep">
        Riya · Meera · Kavita
      </p>
      <h1 className="font-display text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
        ghar chahta hai
      </h1>
      <p className="mt-5 max-w-md text-lg leading-relaxed text-cocoa-soft">
        Let&apos;s find a home that works for all three of you, without the WhatsApp back-and-forth.
      </p>
    </section>
  );
}
