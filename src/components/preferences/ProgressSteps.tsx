import type { Person } from "@/config/people";
import { colorClasses } from "@/config/theme";
import { cn } from "@/lib/cn";

export function ProgressSteps({ person, labels, current }: { person: Person; labels: string[]; current: number }) {
  const color = colorClasses[person.color];
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-cocoa-soft">
        Step {current + 1} of {labels.length} · <span className={color.text}>{labels[current]}</span>
      </p>
      <div
        className="flex gap-1.5"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={labels.length}
        aria-valuenow={current + 1}
        aria-label="Form progress"
      >
        {labels.map((label, i) => (
          <span
            key={label}
            className={cn("h-2 flex-1 rounded-full transition-colors duration-300", i <= current ? color.fill : "bg-line")}
          />
        ))}
      </div>
    </div>
  );
}
