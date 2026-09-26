import type { Person } from "@/config/people";
import { colorClasses } from "@/config/theme";
import { getAvatarSrc } from "@/lib/avatar";
import { cn } from "@/lib/cn";

type Size = "xs" | "sm" | "md" | "lg" | "xl";

const sizes: Record<Size, string> = {
  xs: "size-6 ring-1 ring-offset-1",
  sm: "size-10 ring-2",
  md: "size-14 ring-3",
  lg: "size-24 ring-4",
  xl: "size-32 ring-4",
};

interface AvatarProps {
  person: Person;
  size?: Size;
  className?: string;
}

/** A friend's illustrated avatar, ringed in her signature colour. */
export function Avatar({ person, size = "md", className }: AvatarProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- generated SVG data URI, nothing to optimise
    <img
      src={getAvatarSrc(person)}
      alt={`${person.name}'s avatar`}
      className={cn(
        "rounded-full object-cover ring-offset-2 ring-offset-cream",
        sizes[size],
        colorClasses[person.color].ring,
        className,
      )}
    />
  );
}
