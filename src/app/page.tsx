import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { PersonPicker } from "@/components/home/PersonPicker";

export default function Home() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-14 px-4 pb-16 pt-12 sm:gap-16 sm:px-6 sm:pt-20">
      <Hero />
      <PersonPicker />
      <HowItWorks />
    </main>
  );
}
