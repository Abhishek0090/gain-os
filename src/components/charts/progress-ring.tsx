import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** SVG ring for a single value against a target. Server-renderable; the label inside carries the number. */
export function ProgressRing({
  value,
  max,
  size = 148,
  stroke = 12,
  colorClassName = "text-calories",
  children,
  label,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  colorClassName?: string;
  children?: ReactNode;
  label: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          stroke="currentColor"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
          className={cn("transition-[stroke-dashoffset] duration-700 ease-out", colorClassName)}
          style={ratio === 0 ? { opacity: 0 } : undefined}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}
