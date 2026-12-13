import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireOnboardedUser } from "@/lib/auth/dal";
import { getPlan, listExercises } from "@/lib/services/workouts";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { PlanForm } from "@/components/workouts/plan-form";
import { BackLink } from "@/components/workouts/back-link";

export const metadata: Metadata = { title: "Edit plan" };

export default function EditPlanPage({ params }: PageProps<"/workouts/plans/[id]/edit">) {
  return (
    <div className="space-y-6">
      <BackLink href="/workouts" label="Workouts" />
      <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
        <EditPlan params={params} />
      </Suspense>
    </div>
  );
}

async function EditPlan({ params }: { params: PageProps<"/workouts/plans/[id]/edit">["params"] }) {
  const { user } = await requireOnboardedUser();
  const { id } = await params;
  const [plan, exercises] = await Promise.all([getPlan(user.id, id), listExercises(user.id)]);
  if (!plan) notFound();
  return (
    <div className="space-y-6">
      <PageHeader title={`Edit ${plan.name}`} description="Workouts you already logged from this plan don't change." />
      <PlanForm
        planId={plan.id}
        exercises={exercises}
        defaults={{
          name: plan.name,
          description: plan.description ?? "",
          exercises: plan.exercises.map((e) => ({ exerciseId: e.exerciseId, targetSets: e.targetSets, targetReps: e.targetReps })),
        }}
      />
    </div>
  );
}
