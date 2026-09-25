import Link from "next/link";
import { notFound } from "next/navigation";
import { PreferenceFlow } from "@/components/preferences/PreferenceFlow";
import { Avatar } from "@/components/ui";
import { getPerson, people } from "@/config/people";
import { colorClasses } from "@/config/theme";
import { cn } from "@/lib/cn";

export function generateStaticParams() {
  return people.map((p) => ({ person: p.id }));
}

export default async function PersonPage({ params }: PageProps<"/me/[person]">) {
  const person = getPerson((await params).person);
  if (!person) notFound();
  const color = colorClasses[person.color];

  return (
    <main className="mx-auto max-w-xl px-4 pb-4 pt-6 sm:px-6 sm:pt-10">
      <header className={cn("mb-8 flex items-center gap-4 rounded-card p-4", color.soft)}>
        <Avatar person={person} size="md" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl font-semibold">{person.name}&apos;s ghar wishlist</h1>
          <p className="text-sm text-cocoa-soft">🔒 Private: only you can see your answers</p>
        </div>
        <Link href="/" className="shrink-0 rounded-full px-3 py-2 text-sm font-bold text-cocoa-soft hover:bg-white/60 hover:text-cocoa">
          Home
        </Link>
      </header>
      <PreferenceFlow person={person} />
    </main>
  );
}
