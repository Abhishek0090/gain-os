import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Sessions per week for the last 8 weeks, with the weekly goal as a dashed line. */
export function FrequencyCard({ weeks, goal }: { weeks: { weekStart: Date; sessions: number }[]; goal: number }) {
  const max = Math.max(goal, ...weeks.map((w) => w.sessions), 1);
  const goalPct = (goal / max) * 100;
  const hit = weeks.filter((w) => w.sessions >= goal && goal > 0).length;
  const avg = weeks.reduce((n, w) => n + w.sessions, 0) / weeks.length;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Weekly frequency</CardTitle>
        <CardDescription>
          Last 8 weeks · goal hit {hit} of 8 · average {avg.toFixed(1)} a week
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="relative h-40">
          {goal > 0 ? (
            <div className="absolute inset-x-0 border-t border-dashed border-muted-foreground/50" style={{ bottom: `${goalPct}%` }}>
              <span className="absolute -top-5 right-0 text-xs text-muted-foreground">Goal {goal}</span>
            </div>
          ) : null}
          <ol className="relative flex h-full items-end gap-2" aria-label="Workouts per week">
            {weeks.map((w, i) => (
              <li key={w.weekStart.getTime()} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs font-semibold tabular-nums">{w.sessions || ""}</span>
                <span
                  role="img"
                  aria-label={`Week of ${formatDate(w.weekStart, { day: "numeric", month: "short" })}: ${w.sessions} workout${w.sessions === 1 ? "" : "s"}`}
                  className={cn(
                    "w-full rounded-t-lg rounded-b-sm",
                    w.sessions === 0 ? "bg-muted" : w.sessions >= goal ? "bg-primary" : "bg-carbs/70",
                    i === weeks.length - 1 && "ring-2 ring-foreground/60 ring-offset-2 ring-offset-card",
                  )}
                  style={{ height: w.sessions ? `${(w.sessions / max) * 100}%` : "6px" }}
                />
              </li>
            ))}
          </ol>
        </div>
        <ol className="flex gap-2" aria-hidden>
          {weeks.map((w, i) => (
            <li key={w.weekStart.getTime()} className={cn("flex-1 text-center text-[11px] text-muted-foreground", i === weeks.length - 1 && "font-semibold text-foreground")}>
              {i === weeks.length - 1 ? "This wk" : formatDate(w.weekStart, { day: "numeric", month: "short" })}
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
