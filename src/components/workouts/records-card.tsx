import { Trophy } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { MUSCLE_GROUP_LABELS } from "@/lib/config/workouts";
import { formatDate, formatNumber } from "@/lib/format";
import type { PersonalRecord } from "@/lib/services/workout-stats";

export function RecordsCard({ records }: { records: PersonalRecord[] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Personal records</CardTitle>
        <CardDescription>Best sets per exercise from your logged workouts</CardDescription>
      </CardHeader>
      <CardContent>
        {records.length === 0 ? (
          <EmptyState icon={Trophy} title="No records yet" description="Your heaviest sets appear here once you log workouts." className="py-8" />
        ) : (
          <ul className="divide-y rounded-2xl border">
            {records.slice(0, 8).map((r) => (
              <li key={r.exerciseId} className="flex items-center gap-3 px-4 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-warning-soft text-warning">
                  <Trophy className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{r.exerciseName}</p>
                  <p className="text-[13px] text-muted-foreground">
                    {MUSCLE_GROUP_LABELS[r.muscleGroup]} · {r.totalSets} sets logged
                  </p>
                </div>
                <div className="text-right">
                  {r.heaviest ? (
                    <>
                      <p className="text-base font-semibold tabular-nums">
                        {formatNumber(r.heaviest.weightKg, 1)} kg × {r.heaviest.reps}
                      </p>
                      <p className="text-[13px] text-muted-foreground tabular-nums">
                        {r.bestOneRepMax ? `Est. 1RM ${formatNumber(r.bestOneRepMax.valueKg, 1)} kg · ` : ""}
                        {formatDate(r.heaviest.date, { day: "numeric", month: "short" })}
                      </p>
                    </>
                  ) : r.mostReps ? (
                    <>
                      <p className="text-base font-semibold tabular-nums">{r.mostReps.reps} reps</p>
                      <p className="text-[13px] text-muted-foreground">Bodyweight · {formatDate(r.mostReps.date, { day: "numeric", month: "short" })}</p>
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
        {records.some((r) => r.bestOneRepMax) ? (
          <p className="mt-3 text-xs text-muted-foreground">Est. 1RM uses the Epley formula on sets of 12 reps or fewer. It is an estimate, not a tested max.</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
