import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ProgressRing } from "@/components/charts/progress-ring";
import { formatNumber, percent } from "@/lib/format";
import type { MacroTotals } from "@/lib/services/nutrition";

type Targets = { calories: number; proteinG: number; carbsG: number; fatG: number };

export function TodayNutritionCard({
  totals,
  targets,
  title = "Today's nutrition",
  description = "Logged food against your daily targets",
  showDiaryLink = true,
}: {
  totals: MacroTotals;
  targets: Targets;
  title?: string;
  description?: string;
  showDiaryLink?: boolean;
}) {
  const remaining = Math.max(0, targets.calories - totals.calories);
  const macros = [
    { key: "protein", label: "Protein", value: totals.proteinG, target: targets.proteinG, bar: "bg-protein", dot: "bg-protein" },
    { key: "carbs", label: "Carbs", value: totals.carbsG, target: targets.carbsG, bar: "bg-carbs", dot: "bg-carbs" },
    { key: "fat", label: "Fat", value: totals.fatG, target: targets.fatG, bar: "bg-fat", dot: "bg-fat" },
  ];

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        {showDiaryLink ? (
        <CardAction>
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
            <Link href="/diary">
              Diary <ArrowRight />
            </Link>
          </Button>
        </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="flex items-center justify-center gap-6">
          <ProgressRing
            value={totals.calories}
            max={targets.calories}
            label={`${Math.round(totals.calories)} of ${targets.calories} kcal eaten`}
          >
            <div>
              <p className="text-3xl font-bold tracking-tight tabular-nums">{formatNumber(totals.calories)}</p>
              <p className="text-xs text-muted-foreground">of {formatNumber(targets.calories)} kcal</p>
            </div>
          </ProgressRing>
          <div className="space-y-4 text-[15px]">
            <div>
              <p className="text-xs text-muted-foreground">Remaining</p>
              <p className="font-semibold tabular-nums">{formatNumber(remaining)} kcal</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Calories</p>
              <p className="font-semibold tabular-nums">{percent(totals.calories, targets.calories)}%</p>
            </div>
          </div>
        </div>

        <ul className="space-y-5">
          {macros.map((m) => (
            <li key={m.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-medium">
                  <span className={`size-2 rounded-full ${m.dot}`} aria-hidden />
                  {m.label}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  <span className="font-medium text-foreground">{formatNumber(m.value)}</span> / {formatNumber(m.target)} g
                </span>
              </div>
              <Progress value={percent(m.value, m.target)} className="h-2.5" indicatorClassName={m.bar} aria-label={`${m.label}: ${Math.round(m.value)} of ${m.target} g`} />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
