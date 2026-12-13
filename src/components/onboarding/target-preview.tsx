"use client";

import { Flame, Beef, Wheat, Droplet } from "lucide-react";
import type { DailyTargets } from "@/lib/services/targets";
import { formatNumber } from "@/lib/format";

export function TargetPreview({ targets }: { targets: DailyTargets | null }) {
  const items = [
    { label: "Calories", value: targets?.calories, unit: "kcal", icon: Flame, color: "text-calories" },
    { label: "Protein", value: targets?.proteinG, unit: "g", icon: Beef, color: "text-protein" },
    { label: "Carbs", value: targets?.carbsG, unit: "g", icon: Wheat, color: "text-carbs" },
    { label: "Fat", value: targets?.fatG, unit: "g", icon: Droplet, color: "text-fat" },
  ];
  return (
    <div className="rounded-xl border bg-muted/30 p-4" aria-live="polite">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Estimated daily targets</p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map(({ label, value, unit, icon: Icon, color }) => (
          <div key={label} className="rounded-lg bg-card p-3 shadow-xs ring-1 ring-foreground/5">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Icon className={`size-3.5 ${color}`} aria-hidden /> {label}
            </div>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              {value != null ? formatNumber(value) : "-"} <span className="text-xs font-normal text-muted-foreground">{unit}</span>
            </p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        {targets
          ? `Maintenance is about ${formatNumber(targets.maintenance)} kcal (Mifflin-St Jeor x activity) plus a 400 kcal surplus. You can change the formula or set your own numbers in Settings.`
          : "Fill in age, height, weight and activity to see your estimate."}
      </p>
    </div>
  );
}
