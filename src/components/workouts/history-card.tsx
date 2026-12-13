import Link from "next/link";
import { ChevronRight, Dumbbell } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { Pager } from "@/components/shared/pager";
import { formatDate, formatNumber } from "@/lib/format";
import type { WorkoutDetail } from "@/lib/services/workouts";

export function HistoryCard({ workouts, page, pageCount, total }: { workouts: WorkoutDetail[]; page: number; pageCount: number; total: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>History</CardTitle>
        <CardDescription>Your logged sessions, newest first</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {workouts.length === 0 ? (
          <EmptyState icon={Dumbbell} title="No workouts yet" description="Log your first session to start tracking sets, frequency and records." />
        ) : (
          <ul className="divide-y rounded-2xl border">
            {workouts.map((w) => {
              const sets = w.exercises.reduce((n, e) => n + e.sets.length, 0);
              return (
                <li key={w.id}>
                  <Link
                    href={`/workouts/${w.id}`}
                    className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
                  >
                    <div className="grid w-14 shrink-0 place-items-center rounded-xl bg-muted py-1.5 text-center">
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase">{formatDate(w.date, { month: "short" })}</span>
                      <span className="text-lg leading-none font-bold tabular-nums">{formatDate(w.date, { day: "numeric" })}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold">{w.name}</p>
                      <p className="truncate text-[13px] text-muted-foreground">{w.exercises.map((e) => e.name).join(", ")}</p>
                    </div>
                    <div className="hidden text-right text-[13px] text-muted-foreground tabular-nums sm:block">
                      <p>{w.exercises.length} exercises · {sets} sets</p>
                      <p>
                        {w.durationMin ? `${w.durationMin} min · ` : ""}
                        {w.volumeKg > 0 ? `${formatNumber(w.volumeKg)} kg volume` : "Bodyweight"}
                      </p>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <Pager page={page} pageCount={pageCount} total={total} noun="workouts" hrefFor={(p) => (p > 1 ? `/workouts?page=${p}` : "/workouts")} />
      </CardContent>
    </Card>
  );
}
