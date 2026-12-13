import type { Metadata } from "next";
import { Suspense } from "react";
import { requireOnboardedUser } from "@/lib/auth/dal";
import { listExercises } from "@/lib/services/workouts";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { PlanForm } from "@/components/workouts/plan-form";
import { BackLink } from "@/components/workouts/back-link";

export const metadata: Metadata = { title: "New plan" };

export default function NewPlanPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <BackLink href="/workouts" label="Workouts" />
        <PageHeader title="New workout plan" description="Pick exercises and target sets and reps." />
      </div>
      <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
        <NewPlan />
      </Suspense>
    </div>
  );
}

async function NewPlan() {
  const { user } = await requireOnboardedUser();
  const exercises = await listExercises(user.id);
  return <PlanForm defaults={{ name: "", description: "", exercises: [] }} exercises={exercises} />;
}
