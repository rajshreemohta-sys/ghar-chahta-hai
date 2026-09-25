import { Card } from "@/components/ui";

const steps = [
  {
    emoji: "📝",
    title: "Share what matters to you",
    body: "Each of you fills in your own must-haves and nice-to-haves, privately.",
  },
  {
    emoji: "🤝",
    title: "Spot clashes early",
    body: "Once all three are in, we gently flag anything that can't all be true at once.",
  },
  {
    emoji: "🏠",
    title: "Add flats you find",
    body: "Anyone can add a listing. Flats that break a must-have are set aside, with the reason.",
  },
  {
    emoji: "💛",
    title: "Compare, calmly",
    body: "See what works for each of you and who's compromising on what. You decide together.",
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works">
      <h2 id="how-it-works" className="mb-5 text-center font-display text-2xl font-semibold">
        How it works
      </h2>
      <ol className="grid gap-4 sm:grid-cols-2">
        {steps.map((step, i) => (
          <li key={step.title}>
            <Card className="flex h-full gap-4 p-5">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-cream-deep text-xl">
                <span aria-hidden>{step.emoji}</span>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-cocoa-soft">Step {i + 1}</p>
                <h3 className="mt-0.5 text-lg font-bold">{step.title}</h3>
                <p className="mt-1 leading-relaxed text-cocoa-soft">{step.body}</p>
              </div>
            </Card>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-center text-sm text-cocoa-soft">
        The app never picks the flat for you. It just makes the tradeoffs easy to see.
      </p>
    </section>
  );
}
