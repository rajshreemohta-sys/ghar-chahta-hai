import Link from "next/link";
import { cn } from "@/lib/cn";

const TABS = [
  { href: "/listings", label: "All flats" },
  { href: "/review", label: "Review" },
  { href: "/shortlist", label: "Shortlist" },
] as const;

/** Tabs shared by the flats, review and shortlist pages. */
export function FlatsNav({ current, counts }: { current: (typeof TABS)[number]["href"]; counts?: Partial<Record<(typeof TABS)[number]["href"], number>> }) {
  return (
    <nav aria-label="Flats" className="flex gap-1 rounded-full bg-cream-deep p-1">
      {TABS.map((tab) => {
        const active = tab.href === current;
        const count = counts?.[tab.href];
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex-1 rounded-full px-3 py-2 text-center text-sm font-bold transition",
              active ? "bg-white text-cocoa shadow-soft" : "text-cocoa-soft hover:text-cocoa",
            )}
          >
            {tab.label}
            {count !== undefined && <span className="ml-1 font-normal text-cocoa-soft">{count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
