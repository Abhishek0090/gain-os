import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { WeightChart, type WeightChartPoint } from "@/components/charts/weight-chart";
import { LogWeightDialog } from "./log-weight-dialog";
import { formatSignedKg } from "@/lib/format";

export function WeightJourneyCard({
  points,
  todayKey,
  startKg,
  currentKg,
  targetKg,
  progressPct,
}: {
  points: WeightChartPoint[];
  todayKey: string;
  startKg: number;
  currentKg: number;
  targetKg: number;
  progressPct: number;
}) {
  const stats = [
    { label: "Start", value: `${startKg.toFixed(1)} kg` },
    { label: "Current", value: `${currentKg.toFixed(1)} kg` },
    { label: "Gained", value: formatSignedKg(currentKg - startKg) },
    { label: "Target", value: `${targetKg.toFixed(1)} kg` },
  ];

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Weight journey</CardTitle>
        <CardDescription>Your logged weigh-ins against your target</CardDescription>
        <CardAction>
          <LogWeightDialog todayKey={todayKey} lastWeightKg={points.at(-1)?.weightKg} />
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-5">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl bg-muted/50 px-4 py-3">
              <dt className="text-[13px] text-muted-foreground">{s.label}</dt>
              <dd className="mt-0.5 text-base font-semibold tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
        <WeightChart points={points} todayKey={todayKey} targetKg={targetKg} />
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">Progress to target</span>
            <span className="text-muted-foreground tabular-nums">{progressPct}%</span>
          </div>
          <Progress value={progressPct} className="h-2" aria-label="Progress to target weight" />
        </div>
      </CardContent>
    </Card>
  );
}
