import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireOnboardedUser } from "@/lib/auth/dal";
import { toDateKey, today } from "@/lib/dates";
import { getLastSets, getWorkout, listExercises } from "@/lib/services/workouts";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkoutForm } from "@/components/workouts/workout-form";
import { BackLink } from "@/components/workouts/back-link";

export const metadata: Metadata = { title: "Edit workout" };

export default function EditWorkoutPage({ params }: PageProps<"/workouts/[id]/edit">) {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem] rounded-3xl" />}>
      <EditWorkout params={params} />
    </Suspense>
  );
}

async function EditWorkout({ params }: { params: PageProps<"/workouts/[id]/edit">["params"] }) {
  const { user, profile } = await requireOnboardedUser();
  const { id } = await params;
  const [w, exercises] = await Promise.all([getWorkout(user.id, id), listExercises(user.id)]);
  if (!w) notFound();
  const lastSets = await getLastSets(user.id, exercises.map((e) => e.id));

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <BackLink href={`/workouts/${w.id}`} label={w.name} />
        <PageHeader title="Edit workout" description="Changes replace this session's exercises and sets." />
      </div>
      <WorkoutForm
        workoutId={w.id}
        todayKey={toDateKey(today(profile.timezone))}
        exercises={exercises}
        lastSets={Object.fromEntries(lastSets)}
        defaults={{
          name: w.name,
          date: toDateKey(w.date),
          durationMin: w.durationMin ?? undefined,
          notes: w.notes ?? "",
          planId: w.planId,
          exercises: w.exercises.map((e) => ({ exerciseId: e.exerciseId, sets: e.sets.map((s) => ({ reps: s.reps, weightKg: s.weightKg })) })),
        }}
      />
    </div>
  );
}
