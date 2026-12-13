import type { Metadata } from "next";
import { Suspense } from "react";
import { requireOnboardedUser } from "@/lib/auth/dal";
import { addDays, fromDateKey, toDateKey, today } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { getDayNutrition } from "@/lib/services/nutrition";
import { getDailyTotals } from "@/lib/services/diary";
import { dateKeySchema } from "@/lib/validations/food";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { DateNav } from "@/components/diary/date-nav";
import { MealSection } from "@/components/diary/meal-section";
import { WeekSummaryCard } from "@/components/diary/week-summary-card";
import { TodayNutritionCard } from "@/components/dashboard/today-nutrition-card";

export const metadata: Metadata = { title: "Food Diary" };

export default function DiaryPage({ searchParams }: PageProps<"/diary">) {
  return (
    <Suspense fallback={<DiarySkeleton />}>
      <Diary searchParams={searchParams} />
    </Suspense>
  );
}

/** Reads ?date=YYYY-MM-DD; anything invalid or in the future falls back to today in the user's timezone. */
function resolveDay(raw: unknown, todayDate: Date): Date {
  const parsed = dateKeySchema.safeParse(raw);
  if (!parsed.success) return todayDate;
  try {
    const d = fromDateKey(parsed.data);
    return d.getTime() > todayDate.getTime() ? todayDate : d;
  } catch {
    return todayDate;
  }
}

async function Diary({ searchParams }: { searchParams: PageProps<"/diary">["searchParams"] }) {
  const { user, profile } = await requireOnboardedUser();
  const todayDate = today(profile.timezone);
  const day = resolveDay((await searchParams).date, todayDate);
  const dateKey = toDateKey(day);
  const todayKey = toDateKey(todayDate);
  const isToday = dateKey === todayKey;

  const [nutrition, week] = await Promise.all([
    getDayNutrition(user.id, day),
    getDailyTotals(user.id, addDays(day, -6), day),
  ]);

  const label = isToday ? "Today" : formatDate(day, { weekday: "short", day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Food Diary"
        description={isToday ? "Log what you eat. Totals update as you go." : `Viewing ${formatDate(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}.`}
        actions={
          <DateNav
            dateKey={dateKey}
            todayKey={todayKey}
            prevKey={toDateKey(addDays(day, -1))}
            nextKey={isToday ? null : toDateKey(addDays(day, 1))}
            label={label}
          />
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <section aria-label="Meals" className="min-w-0 space-y-4">
          {nutrition.meals.map((meal) => (
            <MealSection key={meal.type} meal={meal} dateKey={dateKey} canLog />
          ))}
        </section>

        <aside className="min-w-0 space-y-4 xl:sticky xl:top-26" aria-label="Day summary">
          <TodayNutritionCard
            title={isToday ? "Today's totals" : "Day totals"}
            description={`${nutrition.entryCount} ${nutrition.entryCount === 1 ? "entry" : "entries"} against your targets`}
            totals={nutrition.totals}
            targets={{ calories: profile.calorieTarget, proteinG: profile.proteinTargetG, carbsG: profile.carbsTargetG, fatG: profile.fatTargetG }}
            showDiaryLink={false}
          />
          <WeekSummaryCard days={week} calorieTarget={profile.calorieTarget} selectedKey={dateKey} todayKey={todayKey} />
        </aside>
      </div>
    </div>
  );
}

function DiarySkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading diary">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-10 w-64 rounded-xl" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-3xl" />)}
        </div>
        <Skeleton className="h-[30rem] rounded-3xl" />
      </div>
    </div>
  );
}
