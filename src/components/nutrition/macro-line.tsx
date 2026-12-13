import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Compact "kcal · P · C · F" line. Text carries the values; the dots are decoration. */
export function MacroLine({
  calories,
  proteinG,
  carbsG,
  fatG,
  className,
}: {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  className?: string;
}) {
  const items = [
    { label: "P", value: proteinG, dot: "bg-protein", title: "Protein" },
    { label: "C", value: carbsG, dot: "bg-carbs", title: "Carbs" },
    { label: "F", value: fatG, dot: "bg-fat", title: "Fat" },
  ];
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground tabular-nums", className)}>
      <span className="font-semibold text-foreground">{formatNumber(calories)} kcal</span>
      {items.map((m) => (
        <span key={m.label} className="inline-flex items-center gap-1" title={m.title}>
          <span className={cn("size-1.5 rounded-full", m.dot)} aria-hidden />
          <span className="sr-only">{m.title}</span>
          <span aria-hidden>{m.label}</span> {formatNumber(m.value, 1)} g
        </span>
      ))}
    </span>
  );
}
