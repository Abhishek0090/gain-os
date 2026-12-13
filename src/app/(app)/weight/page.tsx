import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarClock, Goal, Hourglass, Scale, TrendingUp } from "lucide-react";
import { z } from "zod";
import { requireOnboardedUser } from "@/lib/auth/dal";
import { toDateKey, today } from "@/lib/dates";
import { formatDate, formatSignedKg } from "@/lib/format";
import { getWeightHistory, listWeightEntries } from "@/lib/services/weight";
import { averagesByPeriod, estimateTargetDate, linearTrend, progressToTarget } from "@/lib/services/weight-stats";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { MetricCard } from "@/components/dashboard/metric-card";
import { LogWeightDialog } from "@/components/dashboard/log-weight-dialog";
import { WeightChart } from "@/components/charts/weight-chart";
import { AveragesCard } from "@/components/weight/averages-card";
import { WeightHistory } from "@/components/weight/weight-history";

export const metadata: Metadata = { title: "Weight Progress" };

const pageSchema = z.coerce.number<number>().int().min(1).max(10_000).catch(1);

export default function WeightPage({ searchParams }: PageProps<"/weight">) {
  return (
    <Suspense fallback={<WeightSkeleton />}>
      <Weight searchParams={searchParams} />
    </Suspense>
  );
}

async function Weight({ searchParams }: { searchParams: PageProps<"/weight">["searchParams"] }) {
  const { user, profile } = await requireOnboardedUser();
  const day = today(profile.timezone);
  const todayKey = toDateKey(day);
  const page = pageSchema.parse((await searchParams).page);

  // Two years of history covers the chart's longest range plus older averages.
  const [history, list] = await Promise.all([getWeightHistory(user.id, day, 730), listWeightEntries(user.id, page)]);

  const latest = history.at(-1);
  const first = history[0];
  const currentKg = latest?.weightKg ?? profile.startWeightKg;
  // "Gained" counts from the first real weigh-in; the onboarding weight is itself one.
  const baselineKg = first?.weightKg ?? profile.startWeightKg;
  const progress = progressToTarget(baselineKg, currentKg, profile.targetWeightKg);
  const trend = linearTrend(history);
  const estimate = estimateTargetDate(currentKg, profile.targetWeightKg, trend, day);

  const estimateValue =
    estimate.status === "estimate"
      ? formatDate(estimate.date, { month: "short", year: "numeric" })
      : estimate.status === "reached"
        ? "Reached"
        : "Not yet";
  const estimateHint =
    estimate.status === "estimate"
      ? `About ${estimate.weeks} week${estimate.weeks === 1 ? "" : "s"} at your current rate`
      : estimate.status === "reached"
        ? "You're at or above your target"
        : estimate.status === "not-gaining"
          ? "Your recent trend isn't upward"
          : "Needs 4+ weigh-ins over 10+ days";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Weight Progress"
        description="Your logged weigh-ins, averages and trend toward your target."
        actions={<LogWeightDialog todayKey={todayKey} lastWeightKg={latest?.weightKg} size="default" />}
      />

      <section aria-label="Weight summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        <MetricCard
          label="Current"
          value={currentKg.toFixed(1)}
          unit="kg"
          icon={Scale}
          accent="primary"
          hint={latest ? `Logged ${formatDate(latest.date, { day: "numeric", month: "short" })}` : "From onboarding"}
        />
        <MetricCard
          label="Total gained"
          value={formatSignedKg(progress.gained, 1).replace(" kg", "")}
          unit="kg"
          icon={TrendingUp}
          accent={progress.gained >= 0 ? "primary" : "warning"}
          hint={first ? `Since ${formatDate(first.date, { day: "numeric", month: "short", year: "numeric" })}` : "No weigh-ins yet"}
        />
        <MetricCard
          label="Remaining"
          value={progress.remaining.toFixed(1)}
          unit="kg"
          icon={Hourglass}
          accent={progress.remaining === 0 ? "primary" : "warning"}
          hint={`Target ${profile.targetWeightKg.toFixed(1)} kg`}
        />
        <MetricCard
          label="Trend"
          value={trend ? formatSignedKg(trend.perWeekKg, 2).replace(" kg", "") : "N/A"}
          unit={trend ? "kg/wk" : undefined}
          icon={Goal}
          accent={!trend ? "neutral" : trend.perWeekKg >= 0 ? "primary" : "warning"}
          muted={!trend}
          hint={trend ? `${trend.entries} weigh-ins over ${trend.spanDays} days` : "Needs 4+ weigh-ins over 10+ days"}
        />
        <div className="col-span-2 xl:col-span-1">
          <MetricCard label="Estimated target date" value={estimateValue} icon={CalendarClock} accent="neutral" muted={estimate.status !== "estimate"} hint={estimateHint} />
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Weight chart</CardTitle>
            <CardDescription>Logged weigh-ins only; days without an entry are not filled in</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <WeightChart points={history.map((p) => ({ date: toDateKey(p.date), weightKg: p.weightKg }))} todayKey={todayKey} targetKg={profile.targetWeightKg} />
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">Progress to target</span>
                <span className="text-muted-foreground tabular-nums">
                  {baselineKg.toFixed(1)} kg → {profile.targetWeightKg.toFixed(1)} kg · {progress.pct}%
                </span>
              </div>
              <Progress value={progress.pct} className="h-2.5" aria-label="Progress to target weight" />
            </div>
            {trend ? (
              <p className="rounded-2xl bg-muted/50 px-4 py-3 text-[13px] text-muted-foreground">
                The trend is a straight-line fit through your last {trend.spanDays} days of weigh-ins. The target date projects that rate forward;
                it is an estimate, not a prediction. A gain of about 0.25-0.5 kg a week is a common, steady pace.
              </p>
            ) : null}
          </CardContent>
        </Card>
        <AveragesCard weekly={averagesByPeriod(history, "week")} monthly={averagesByPeriod(history, "month")} />
      </div>

      <WeightHistory rows={list.items} page={list.page} pageCount={list.pageCount} total={list.total} todayKey={todayKey} />
    </div>
  );
}

function WeightSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading weight">
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-3xl" />)}
      </div>
      <Skeleton className="h-[28rem] rounded-3xl" />
    </div>
  );
}
