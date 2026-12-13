import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, formatNumber } from "@/lib/format";
import { toDateKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

type Day = { date: Date; calories: number; proteinG: number; logged: boolean };

/**
 * Last 7 days of calories against the target. Bars are links to that day.
 * The average only counts days with something logged, and says so.
 */
export function WeekSummaryCard({ days, calorieTarget, selectedKey, todayKey }: { days: Day[]; calorieTarget: number; selectedKey: string; todayKey: string }) {
  const logged = days.filter((d) => d.logged);
  const avgCalories = logged.length ? logged.reduce((n, d) => n + d.calories, 0) / logged.length : null;
  const avgProtein = logged.length ? logged.reduce((n, d) => n + d.proteinG, 0) / logged.length : null;
  const max = Math.max(calorieTarget, ...days.map((d) => d.calories)) * 1.05;
  const targetPct = (calorieTarget / max) * 100;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Last 7 days</CardTitle>
        <CardDescription>Calories per day against your {formatNumber(calorieTarget)} kcal target</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="relative h-36">
          <div
            className="absolute inset-x-0 border-t border-dashed border-muted-foreground/50"
            style={{ bottom: `${targetPct}%` }}
            aria-hidden
          />
          <ol className="relative flex h-full items-end gap-2" aria-label="Calories by day">
            {days.map((d) => {
              const key = toDateKey(d.date);
              const pct = (d.calories / max) * 100;
              const label = `${formatDate(d.date, { weekday: "long", day: "numeric", month: "short" })}: ${d.logged ? `${Math.round(d.calories)} kcal` : "nothing logged"}`;
              return (
                <li key={key} className="flex h-full flex-1 flex-col justify-end">
                  <Link
                    href={key === todayKey ? "/diary" : `/diary?date=${key}`}
                    scroll={false}
                    aria-label={label}
                    title={label}
                    className={cn(
                      "block min-h-1.5 rounded-t-lg rounded-b-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                      !d.logged ? "bg-muted" : d.calories >= calorieTarget ? "bg-primary" : "bg-calories/70 hover:bg-calories",
                      key === selectedKey && "ring-2 ring-foreground/70 ring-offset-2 ring-offset-card",
                    )}
                    style={{ height: d.logged ? `${Math.max(pct, 3)}%` : "6px" }}
                  />
                </li>
              );
            })}
          </ol>
        </div>
        <ol className="-mt-3 flex gap-2" aria-hidden>
          {days.map((d) => (
            <li key={d.date.getTime()} className={cn("flex-1 text-center text-xs text-muted-foreground", toDateKey(d.date) === selectedKey && "font-semibold text-foreground")}>
              {formatDate(d.date, { weekday: "narrow" })}
            </li>
          ))}
        </ol>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-muted/50 px-4 py-3">
            <dt className="text-[13px] text-muted-foreground">Avg calories</dt>
            <dd className="text-base font-semibold tabular-nums">{avgCalories === null ? "No data" : `${formatNumber(avgCalories)} kcal`}</dd>
          </div>
          <div className="rounded-2xl bg-muted/50 px-4 py-3">
            <dt className="text-[13px] text-muted-foreground">Avg protein</dt>
            <dd className="text-base font-semibold tabular-nums">{avgProtein === null ? "No data" : `${formatNumber(avgProtein)} g`}</dd>
          </div>
        </dl>
        <p className="text-xs text-muted-foreground">
          {logged.length === 0 ? "Nothing logged in the last 7 days." : `Averages use the ${logged.length} day${logged.length === 1 ? "" : "s"} with food logged.`}
          {" "}Green bars reached the target.
        </p>
      </CardContent>
    </Card>
  );
}
