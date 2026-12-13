import type { Metadata } from "next";
import Link from "next/link";
import { Beef, Flame, Goal, Scale, TrendingDown, TrendingUp, Minus, Plus, Hourglass } from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth/dal";
import { diffInDays, startOfWeek, today, toDateKey } from "@/lib/dates";
import { formatDate, formatNumber, formatSignedKg, percent } from "@/lib/format";
import { getWeightHistory } from "@/lib/services/weight";
import { progressToTarget, weeklyChange } from "@/lib/services/weight-stats";
import { getDayNutrition } from "@/lib/services/nutrition";
import { getMonthSpend, getRecentActivity, getWeekWorkoutSummary } from "@/lib/services/dashboard";
import { buildNextSteps } from "@/lib/services/next-steps";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { MetricCard } from "@/components/dashboard/metric-card";
import { WeightJourneyCard } from "@/components/dashboard/weight-journey-card";
import { TodayNutritionCard } from "@/components/dashboard/today-nutrition-card";
import { TodaysMealsCard } from "@/components/dashboard/todays-meals-card";
import { WorkoutSummaryCard } from "@/components/dashboard/workout-summary-card";
import { MonthlySpendCard } from "@/components/dashboard/monthly-spend-card";
import { RecentActivityCard } from "@/components/dashboard/recent-activity-card";
import { CoachCard } from "@/components/dashboard/coach-card";

export const metadata: Metadata = { title: "Overview" };

function greeting(timezone: string, now: Date) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: timezone }).format(now));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const { user, profile } = await requireOnboardedUser();
  const now = new Date();
  const day = today(profile.timezone, now);
  const todayKey = toDateKey(day);

  const [history, nutrition, workouts, spend, activity] = await Promise.all([
    getWeightHistory(user.id, day),
    getDayNutrition(user.id, day),
    getWeekWorkoutSummary(user.id, day),
    getMonthSpend(user.id, day, profile.monthlyFoodBudget),
    getRecentActivity(user.id, profile.currency),
  ]);

  const latest = history.at(-1);
  const currentKg = latest?.weightKg ?? profile.startWeightKg;
  const progress = progressToTarget(profile.startWeightKg, currentKg, profile.targetWeightKg);
  const weekly = weeklyChange(history);
  const todayIndex = diffInDays(day, startOfWeek(day));

  const steps = buildNextSteps({
    weighedToday: latest ? toDateKey(latest.date) === todayKey : false,
    calories: { eaten: nutrition.totals.calories, target: profile.calorieTarget },
    protein: { eaten: nutrition.totals.proteinG, target: profile.proteinTargetG },
    workouts: { done: workouts.sessions, goal: profile.workoutsPerWeek, daysLeftInWeek: 7 - todayIndex },
    spend: { spent: spend.spent, budget: spend.budget, elapsedDays: spend.elapsedDays, totalDays: spend.totalDays },
  });

  const firstName = user.name?.split(" ")[0] ?? "there";
  const WeeklyIcon = !weekly ? Minus : weekly.perWeekKg >= 0 ? TrendingUp : TrendingDown;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting(profile.timezone, now)}, ${firstName}`}
        description={formatDate(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        actions={
          <Button asChild>
            <Link href="/diary"><Plus /> Log food</Link>
          </Button>
        }
      />

      <section aria-label="Key metrics" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3 2xl:grid-cols-6">
        <MetricCard
          label="Current weight"
          value={currentKg.toFixed(1)}
          unit="kg"
          icon={Scale}
          accent="primary"
          hint={latest ? `Logged ${formatDate(latest.date, { day: "numeric", month: "short" })}` : "From onboarding"}
        />
        <MetricCard label="Target weight" value={profile.targetWeightKg.toFixed(1)} unit="kg" icon={Goal} accent="neutral" hint={`${progress.pct}% of the way there`} progress={progress.pct} />
        <MetricCard
          label="Remaining"
          value={progress.remaining.toFixed(1)}
          unit="kg"
          icon={Hourglass}
          accent={progress.remaining === 0 ? "primary" : "warning"}
          hint={progress.remaining === 0 ? "Target reached" : `${formatSignedKg(progress.gained)} since you started`}
        />
        <MetricCard
          label="Calories today"
          value={formatNumber(nutrition.totals.calories)}
          unit={`/ ${formatNumber(profile.calorieTarget)} kcal`}
          icon={Flame}
          accent="calories"
          progress={percent(nutrition.totals.calories, profile.calorieTarget)}
          hint={`${percent(nutrition.totals.calories, profile.calorieTarget)}% of target`}
        />
        <MetricCard
          label="Protein today"
          value={formatNumber(nutrition.totals.proteinG)}
          unit={`/ ${profile.proteinTargetG} g`}
          icon={Beef}
          accent="protein"
          progress={percent(nutrition.totals.proteinG, profile.proteinTargetG)}
          hint={`${percent(nutrition.totals.proteinG, profile.proteinTargetG)}% of target`}
        />
        <MetricCard
          label="Weekly change"
          value={weekly ? formatSignedKg(weekly.perWeekKg, 2).replace(" kg", "") : "N/A"}
          unit={weekly ? "kg/wk" : undefined}
          icon={WeeklyIcon}
          accent={!weekly ? "neutral" : weekly.perWeekKg >= 0 ? "primary" : "warning"}
          muted={!weekly}
          hint={weekly ? `Over the last ${weekly.spanDays} days` : "Needs weigh-ins about a week apart"}
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <WeightJourneyCard
            points={history.map((p) => ({ date: toDateKey(p.date), weightKg: p.weightKg }))}
            todayKey={todayKey}
            startKg={profile.startWeightKg}
            currentKg={currentKg}
            targetKg={profile.targetWeightKg}
            progressPct={progress.pct}
          />
        </div>
        <TodayNutritionCard
          totals={nutrition.totals}
          targets={{ calories: profile.calorieTarget, proteinG: profile.proteinTargetG, carbsG: profile.carbsTargetG, fatG: profile.fatTargetG }}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TodaysMealsCard meals={nutrition.meals} />
        </div>
        <CoachCard steps={steps} />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <WorkoutSummaryCard
          sessions={workouts.sessions}
          goal={profile.workoutsPerWeek}
          minutes={workouts.minutes}
          sets={workouts.sets}
          days={workouts.days}
          todayIndex={todayIndex}
        />
        <MonthlySpendCard
          spent={spend.spent}
          budget={spend.budget}
          currency={profile.currency}
          dailyAverage={spend.dailyAverage}
          elapsedDays={spend.elapsedDays}
          totalDays={spend.totalDays}
          monthLabel={formatDate(day, { month: "long", year: "numeric" })}
        />
        <div className="md:col-span-2 xl:col-span-1">
          <RecentActivityCard items={activity} now={now} />
        </div>
      </div>
    </div>
  );
}
