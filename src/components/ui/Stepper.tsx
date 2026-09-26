"use client";

interface Props {
  id: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** e.g. n => `${n} bathroom${n === 1 ? "" : "s"}` */
  format: (value: number) => string;
  label: string;
}

/** − value + control for small counts. */
export function Stepper({ id, value, min, max, onChange, format, label }: Props) {
  const button = "size-11 rounded-full border border-line bg-white text-xl font-bold hover:bg-cream-deep disabled:opacity-40";
  return (
    <div className="flex items-center gap-3" role="group" aria-labelledby={id}>
      <button type="button" aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)} className={button}>
        −
      </button>
      <span className="min-w-28 text-center text-lg font-bold" aria-live="polite">
        {format(value)}
      </span>
      <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className={button}>
        +
      </button>
    </div>
  );
}
