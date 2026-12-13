import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Pencil } from "lucide-react";
import { deleteWorkoutAction } from "@/actions/workouts";
import { requireOnboardedUser } from "@/lib/auth/dal";
import { getWorkout } from "@/lib/services/workouts";
import { estimatedOneRepMax, setVolume } from "@/lib/services/workout-stats";
import { MUSCLE_GROUP_LABELS } from "@/lib/config/workouts";
import { formatDate, formatNumber } from "@/lib/format";
import { PageHeader } from "@/components/shared/page-header";
import { ConfirmDeleteButton } from "@/components/shared/confirm-delete-button";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BackLink } from "@/components/workouts/back-link";

export const metadata: Metadata = { title: "Workout" };

export default function WorkoutPage({ params }: PageProps<"/workouts/[id]">) {
  return (
    <div className="space-y-6">
      <BackLink href="/workouts" label="Workouts" />
      <Suspense fallback={<Skeleton className="h-[32rem] rounded-3xl" />}>
        <WorkoutDetailView params={params} />
      </Suspense>
    </div>
  );
}

async function WorkoutDetailView({ params }: { params: PageProps<"/workouts/[id]">["params"] }) {
  const { user } = await requireOnboardedUser();
  const { id } = await params;
  const w = await getWorkout(user.id, id);
  if (!w) notFound();

  const sets = w.exercises.reduce((n, e) => n + e.sets.length, 0);
  const stats = [
    { label: "Exercises", value: String(w.exercises.length) },
    { label: "Sets", value: String(sets) },
    { label: "Duration", value: w.durationMin ? `${w.durationMin} min` : "Not recorded" },
    { label: "Volume", value: w.volumeKg > 0 ? `${formatNumber(w.volumeKg)} kg` : "Bodyweight" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={w.name}
        description={`${formatDate(w.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}${w.planName ? ` · from plan ${w.planName}` : ""}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href={`/workouts/${w.id}/edit`}><Pencil /> Edit</Link>
            </Button>
            <ConfirmDeleteButton
              id={w.id}
              action={deleteWorkoutAction}
              title={`Delete ${w.name}?`}
              description="This removes the session and its sets from your history, frequency and records."
              redirectTo="/workouts"
            />
          </>
        }
      />

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border bg-card px-5 py-4">
            <dt className="text-[13px] text-muted-foreground">{s.label}</dt>
            <dd className="mt-1 text-xl font-bold tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 lg:grid-cols-2">
        {w.exercises.map((e, i) => (
          <Card key={e.id}>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-xl bg-accent text-sm font-bold text-accent-foreground">{i + 1}</span>
                {e.name}
              </CardTitle>
              <CardDescription className="pl-12">
                {MUSCLE_GROUP_LABELS[e.muscleGroup]}
                {setVolume(e.sets) > 0 ? ` · ${formatNumber(setVolume(e.sets))} kg volume` : ""}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-hidden rounded-2xl border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="pl-4">Set</TableHead>
                      <TableHead className="text-right">Reps</TableHead>
                      <TableHead className="text-right">Weight</TableHead>
                      <TableHead className="pr-4 text-right">Est. 1RM</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {e.sets.map((s) => {
                      const e1rm = estimatedOneRepMax(s.weightKg, s.reps);
                      return (
                        <TableRow key={s.setNumber}>
                          <TableCell className="pl-4 font-medium">{s.setNumber}</TableCell>
                          <TableCell className="text-right tabular-nums">{s.reps}</TableCell>
                          <TableCell className="text-right tabular-nums">{s.weightKg > 0 ? `${formatNumber(s.weightKg, 1)} kg` : "Bodyweight"}</TableCell>
                          <TableCell className="pr-4 text-right text-muted-foreground tabular-nums">{e1rm ? `${formatNumber(e1rm, 1)} kg` : ""}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {w.notes ? (
        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[15px] whitespace-pre-line">{w.notes}</p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
