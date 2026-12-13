import type { Metadata } from "next";
import { Suspense } from "react";
import { requireOnboardedUser } from "@/lib/auth/dal";
import { toDateKey, today } from "@/lib/dates";
import { getLastSets, getPlan, listExercises } from "@/lib/services/workouts";
import type { WorkoutInput } from "@/lib/validations/workout";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkoutForm } from "@/components/workouts/workout-form";
import { BackLink } from "@/components/workouts/back-link";

export const metadata: Metadata = { title: "Log workout" };

export default function NewWorkoutPage({ searchParams }: PageProps<"/workouts/new">) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <BackLink href="/workouts" label="Workouts" />
        <PageHeader title="Log workout" description="Record what you did. Sets start from your last session for each exercise." />
      </div>
      <Suspense fallback={<Skeleton className="h-[32rem] rounded-3xl" />}>
        <NewWorkout searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewWorkout({ searchParams }: { searchParams: PageProps<"/workouts/new">["searchParams"] }) {
  const { user, profile } = await requireOnboardedUser();
  const { plan: planParam } = await searchParams;
  const todayKey = toDateKey(today(profile.timezone));

  const [exercises, plan] = await Promise.all([
    listExercises(user.id),
    typeof planParam === "string" && planParam.length <= 64 ? getPlan(user.id, planParam) : Promise.resolve(null),
  ]);
  const lastSets = await getLastSets(user.id, exercises.map((e) => e.id));

  const defaults: WorkoutInput = {
    name: plan?.name ?? "",
    date: todayKey,
    durationMin: undefined,
    notes: "",
    planId: plan?.id ?? null,
    // From a plan: target sets x reps, with the weight you used last time for that set (0 if never done).
    exercises:
      plan?.exercises.map((e) => {
        const last = lastSets.get(e.exerciseId) ?? [];
        return {
          exerciseId: e.exerciseId,
          sets: Array.from({ length: e.targetSets }, (_, i) => ({
            reps: e.targetReps,
            weightKg: last[i]?.weightKg ?? last.at(-1)?.weightKg ?? 0,
          })),
        };
      }) ?? [],
  };

  return <WorkoutForm defaults={defaults} exercises={exercises} lastSets={Object.fromEntries(lastSets)} todayKey={todayKey} />;
}
