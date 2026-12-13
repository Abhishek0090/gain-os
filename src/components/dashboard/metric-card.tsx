import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export type MetricAccent = "primary" | "calories" | "protein" | "carbs" | "neutral" | "warning";

const ACCENTS: Record<MetricAccent, { badge: string; bar: string }> = {
  primary: { badge: "bg-success-soft text-success", bar: "bg-primary" },
  calories: { badge: "bg-calories/12 text-calories", bar: "bg-calories" },
  protein: { badge: "bg-protein/12 text-protein", bar: "bg-protein" },
  carbs: { badge: "bg-carbs/12 text-carbs", bar: "bg-carbs" },
  warning: { badge: "bg-warning-soft text-warning", bar: "bg-warning" },
  neutral: { badge: "bg-secondary text-secondary-foreground", bar: "bg-foreground/60" },
};

export function MetricCard({
  label,
  value,
  unit,
  icon: Icon,
  hint,
  accent = "neutral",
  progress,
  muted,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  icon: LucideIcon;
  hint?: ReactNode;
  accent?: MetricAccent;
  /** 0-100; renders a thin bar under the value. */
  progress?: number;
  /** Greys the value when it is a placeholder for missing data. */
  muted?: boolean;
}) {
  const a = ACCENTS[accent];
  return (
    <Card className="gap-0 p-5 sm:p-6 transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-2xl sm:size-11", a.badge)}>
          <Icon className="size-5" aria-hidden />
        </span>
      </div>
      <p className={cn("-mt-1 text-2xl leading-none font-bold sm:text-[2rem] tracking-tight tabular-nums", muted && "text-muted-foreground")}>
        {value}
        {unit ? <span className="ml-1 text-sm font-medium text-muted-foreground sm:text-base">{unit}</span> : null}
      </p>
      {progress !== undefined ? (
        <Progress value={progress} className="mt-5 h-2" indicatorClassName={a.bar} aria-label={`${label} progress`} />
      ) : null}
      {hint ? <div className={cn("text-[13px] text-muted-foreground", progress !== undefined ? "mt-2.5" : "mt-3.5")}>{hint}</div> : null}
    </Card>
  );
}
