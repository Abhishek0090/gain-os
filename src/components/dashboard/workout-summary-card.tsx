import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function WorkoutSummaryCard({
  sessions,
  goal,
  minutes,
  sets,
  days,
  todayIndex,
  showLink = true,
}: {
  sessions: number;
  goal: number;
  minutes: number;
  sets: number;
  days: boolean[];
  todayIndex: number;
  showLink?: boolean;
}) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>This week&apos;s workouts</CardTitle>
        <CardDescription>Goal: {goal} sessions a week</CardDescription>
        {showLink ? (
          <CardAction>
            <Button asChild variant="ghost" size="icon-sm" aria-label="Open workouts">
              <Link href="/workouts"><ArrowRight /></Link>
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-5">
        <p className="text-4xl font-bold tracking-tight tabular-nums">
          {sessions}
          <span className="text-base font-medium text-muted-foreground"> / {goal}</span>
        </p>
        <ol className="grid grid-cols-7 gap-1.5" aria-label="Workout days this week">
          {days.map((trained, i) => (
            <li key={i} className="flex flex-col items-center gap-1.5">
              <span
                className={cn(
                  "h-11 w-full rounded-xl transition-colors",
                  trained ? "bg-primary" : "bg-muted",
                  i === todayIndex && !trained && "ring-2 ring-primary/40 ring-inset",
                )}
                aria-label={`${DAY_NAMES[i]}: ${trained ? "trained" : "no workout"}`}
                role="img"
              />
              <span className={cn("text-xs text-muted-foreground", i === todayIndex && "font-semibold text-foreground")}>{DAY_LABELS[i]}</span>
            </li>
          ))}
        </ol>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-muted/50 px-4 py-3">
            <dt className="text-[13px] text-muted-foreground">Minutes</dt>
            <dd className="font-semibold tabular-nums">{minutes}</dd>
          </div>
          <div className="rounded-2xl bg-muted/50 px-4 py-3">
            <dt className="text-[13px] text-muted-foreground">Sets</dt>
            <dd className="font-semibold tabular-nums">{sets}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
