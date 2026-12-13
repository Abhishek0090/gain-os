import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { z } from "zod";
import { requireOnboardedUser } from "@/lib/auth/dal";
import { diffInDays, startOfWeek, today } from "@/lib/dates";
import { getWeekWorkoutSummary } from "@/lib/services/dashboard";
import { getPersonalRecords, getWeeklyFrequency, listPlans, listWorkouts } from "@/lib/services/workouts";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkoutSummaryCard } from "@/components/dashboard/workout-summary-card";
import { FrequencyCard } from "@/components/workouts/frequency-card";
import { RecordsCard } from "@/components/workouts/records-card";
import { PlansCard } from "@/components/workouts/plans-card";
import { HistoryCard } from "@/components/workouts/history-card";

export const metadata: Metadata = { title: "Workouts" };

const pageSchema = z.coerce.number<number>().int().min(1).max(10_000).catch(1);

export default function WorkoutsPage({ searchParams }: PageProps<"/workouts">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Workouts"
        description="Plans, sessions, sets and personal records."
        actions={
          <Button asChild>
            <Link href="/workouts/new"><Plus /> Log workout</Link>
          </Button>
        }
      />
      <Suspense fallback={<Body />}>
        <WorkoutsBody searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function WorkoutsBody({ searchParams }: { searchParams: PageProps<"/workouts">["searchParams"] }) {
  const { user, profile } = await requireOnboardedUser();
  const day = today(profile.timezone);
  const page = pageSchema.parse((await searchParams).page);

  const [week, frequency, records, plans, history] = await Promise.all([
    getWeekWorkoutSummary(user.id, day),
    getWeeklyFrequency(user.id, day),
    getPersonalRecords(user.id, day),
    listPlans(user.id),
    listWorkouts(user.id, page),
  ]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-3">
        <WorkoutSummaryCard
          sessions={week.sessions}
          goal={profile.workoutsPerWeek}
          minutes={week.minutes}
          sets={week.sets}
          days={week.days}
          todayIndex={diffInDays(day, startOfWeek(day))}
          showLink={false}
        />
        <div className="lg:col-span-2">
          <FrequencyCard weeks={frequency} goal={profile.workoutsPerWeek} />
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1fr)_28rem]">
        <div className="min-w-0 space-y-4">
          <HistoryCard workouts={history.items} page={history.page} pageCount={history.pageCount} total={history.total} />
          <PlansCard plans={plans} />
        </div>
        <RecordsCard records={records} />
      </div>
    </div>
  );
}

function Body() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading workouts">
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-72 rounded-3xl" />
        <Skeleton className="h-72 rounded-3xl lg:col-span-2" />
      </div>
      <Skeleton className="h-96 rounded-3xl" />
    </div>
  );
}
