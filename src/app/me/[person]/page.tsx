import { notFound } from "next/navigation";
import { Avatar, ButtonLink, Card } from "@/components/ui";
import { getPerson, people } from "@/config/people";

export function generateStaticParams() {
  return people.map((p) => ({ person: p.id }));
}

export default async function PersonPage({ params }: { params: Promise<{ person: string }> }) {
  const { person: id } = await params;
  const person = getPerson(id);
  if (!person) notFound();

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-4 py-12 text-center">
      <Card tone={person.color} className="flex w-full flex-col items-center px-6 py-10">
        <Avatar person={person} size="xl" />
        <h1 className="mt-6 font-display text-3xl font-semibold">Hi {person.name} 👋</h1>
        <p className="mt-3 leading-relaxed text-cocoa-soft">
          Your preferences space is being set up. Soon you&apos;ll be able to share what matters to you here, privately.
        </p>
        <ButtonLink href="/" variant="secondary" className="mt-8">
          ← Back home
        </ButtonLink>
      </Card>
    </main>
  );
}
