import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatCurrency, percent } from "@/lib/format";

export function MonthlySpendCard({
  spent,
  budget,
  currency,
  dailyAverage,
  elapsedDays,
  totalDays,
  monthLabel,
}: {
  spent: number;
  budget: number;
  currency: string;
  dailyAverage: number | null;
  elapsedDays: number;
  totalDays: number;
  monthLabel: string;
}) {
  const used = percent(spent, budget);
  const over = spent > budget;
  const left = budget - spent;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Food spending</CardTitle>
        <CardDescription>{monthLabel} · day {elapsedDays} of {totalDays}</CardDescription>
        <CardAction>
          <Button asChild variant="ghost" size="icon-sm" aria-label="Open budget tracker">
            <Link href="/budget"><ArrowRight /></Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-5">
        <div>
          <p className="text-4xl font-bold tracking-tight tabular-nums">{formatCurrency(spent, currency)}</p>
          <p className="mt-1 text-xs text-muted-foreground">of {formatCurrency(budget, currency)} budget</p>
        </div>
        <div className="space-y-2">
          <Progress value={used} className="h-2" indicatorClassName={over ? "bg-destructive" : used > 85 ? "bg-warning" : "bg-primary"} aria-label={`${used}% of monthly budget used`} />
          <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
            <span>{used}% used</span>
            <span className={over ? "font-medium text-destructive" : undefined}>
              {over ? `${formatCurrency(-left, currency)} over` : `${formatCurrency(left, currency)} left`}
            </span>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-muted/50 px-4 py-3">
            <dt className="text-[13px] text-muted-foreground">Daily average</dt>
            <dd className="font-semibold tabular-nums">{dailyAverage === null ? "No purchases" : formatCurrency(dailyAverage, currency)}</dd>
          </div>
          <div className="rounded-2xl bg-muted/50 px-4 py-3">
            <dt className="text-[13px] text-muted-foreground">Daily budget</dt>
            <dd className="font-semibold tabular-nums">{formatCurrency(budget / totalDays, currency)}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
