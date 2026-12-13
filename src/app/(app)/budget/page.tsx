import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarRange, ChevronLeft, ChevronRight, IndianRupee, Plus, TrendingUp, Wallet } from "lucide-react";
import { z } from "zod";
import { requireOnboardedUser } from "@/lib/auth/dal";
import { daysInMonth, startOfMonth, toDateKey, today } from "@/lib/dates";
import { formatCurrency, formatDate, percent } from "@/lib/format";
import { getMonthBudget, getMonthPurchases, getProteinValue, listPurchases } from "@/lib/services/budget";
import { cumulativeByDay, monthPace, spendByCategory } from "@/lib/services/budget-calc";
import { monthKey, monthKeySchema, monthStart } from "@/lib/validations/budget";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MetricCard } from "@/components/dashboard/metric-card";
import { SpendPaceChart } from "@/components/charts/spend-pace-chart";
import { PurchaseDialog } from "@/components/budget/purchase-dialog";
import { BudgetDialog } from "@/components/budget/budget-dialog";
import { CategoryCard } from "@/components/budget/category-card";
import { ValueCard } from "@/components/budget/value-card";
import { PurchasesCard } from "@/components/budget/purchases-card";

export const metadata: Metadata = { title: "Budget Tracker" };

const pageSchema = z.coerce.number<number>().int().min(1).max(10_000).catch(1);

export default function BudgetPage({ searchParams }: PageProps<"/budget">) {
  return (
    <Suspense fallback={<BudgetSkeleton />}>
      <Budget searchParams={searchParams} />
    </Suspense>
  );
}

function shiftMonth(d: Date, by: number) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + by, 1));
}

async function Budget({ searchParams }: { searchParams: PageProps<"/budget">["searchParams"] }) {
  const { user, profile } = await requireOnboardedUser();
  const sp = await searchParams;
  const day = today(profile.timezone);
  const thisMonth = startOfMonth(day);
  const requested = monthKeySchema.safeParse(sp.month);
  const month = requested.success && monthStart(requested.data).getTime() <= thisMonth.getTime() ? monthStart(requested.data) : thisMonth;
  const isCurrent = month.getTime() === thisMonth.getTime();
  const key = monthKey(month);
  const page = pageSchema.parse(sp.page);
  const currency = profile.currency;
  const todayKey = toDateKey(day);
  const monthLabel = formatDate(month, { month: "long", year: "numeric" });

  const [purchases, list, budget, value] = await Promise.all([
    getMonthPurchases(user.id, month),
    listPurchases(user.id, month, page),
    getMonthBudget(user.id, month, profile.monthlyFoodBudget),
    getProteinValue(user.id, day),
  ]);

  const dim = daysInMonth(month);
  const elapsed = isCurrent ? day.getUTCDate() : dim;
  const spent = purchases.reduce((n, p) => n + p.price, 0);
  const pace = monthPace({ spent, budget: budget.amount, daysInMonth: dim, daysElapsed: elapsed, isCurrentMonth: isCurrent });
  const over = spent > budget.amount;
  const href = (m: Date) => (m.getTime() === thisMonth.getTime() ? "/budget" : `/budget?month=${monthKey(m)}`);
  const CurrencyIcon = currency === "INR" ? IndianRupee : Wallet;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Budget Tracker"
        description="Food spending against your monthly budget, and which foods give the most protein for the money."
        actions={
          <>
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="icon" aria-label="Previous month">
                <Link href={href(shiftMonth(month, -1))} scroll={false}><ChevronLeft /></Link>
              </Button>
              <span className="inline-flex h-10 items-center rounded-xl border bg-card px-4 text-[15px] font-semibold">{monthLabel}</span>
              {isCurrent ? (
                <Button variant="outline" size="icon" aria-label="Next month" disabled><ChevronRight /></Button>
              ) : (
                <Button asChild variant="outline" size="icon" aria-label="Next month">
                  <Link href={href(shiftMonth(month, 1))} scroll={false}><ChevronRight /></Link>
                </Button>
              )}
            </div>
            <BudgetDialog month={key} monthLabel={monthLabel} amount={budget.amount} currency={currency} />
            <PurchaseDialog currency={currency} todayKey={todayKey} trigger={<Button><Plus /> Add purchase</Button>} />
          </>
        }
      />

      <section aria-label="Budget summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <MetricCard
          label="Spent"
          value={formatCurrency(spent, currency)}
          icon={CurrencyIcon}
          accent={over ? "warning" : "primary"}
          progress={percent(spent, budget.amount)}
          hint={`${budget.amount > 0 ? Math.round((spent / budget.amount) * 100) : 0}% of ${formatCurrency(budget.amount, currency)}${budget.isSet ? "" : " (default)"}`}
        />
        <MetricCard
          label={over ? "Over budget" : "Remaining"}
          value={formatCurrency(Math.abs(pace.remaining), currency)}
          icon={Wallet}
          accent={over ? "warning" : "neutral"}
          hint={pace.dailyAllowanceLeft !== null && !over ? `${formatCurrency(pace.dailyAllowanceLeft, currency)} a day for the rest of the month` : isCurrent ? "Budget used up" : "Month closed"}
        />
        <MetricCard
          label="Daily average"
          value={pace.dailyAverage === null ? "N/A" : formatCurrency(pace.dailyAverage, currency)}
          icon={CalendarRange}
          accent="neutral"
          muted={pace.dailyAverage === null}
          hint={pace.dailyBudget !== null ? `Budget allows ${formatCurrency(pace.dailyBudget, currency)} a day` : "No budget set"}
        />
        <MetricCard
          label={isCurrent ? "Projected month" : "Month total"}
          value={isCurrent ? (pace.projected === null ? "N/A" : formatCurrency(pace.projected, currency)) : formatCurrency(spent, currency)}
          icon={TrendingUp}
          accent={pace.projected !== null && pace.projected > budget.amount ? "warning" : "neutral"}
          muted={isCurrent && pace.projected === null}
          hint={isCurrent ? (pace.projected === null ? "Needs at least one purchase" : `At your pace over ${elapsed} day${elapsed === 1 ? "" : "s"}`) : `${purchases.length} purchases`}
        />
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Spending pace</CardTitle>
            <CardDescription>Running total for {monthLabel} against an even spread of your budget</CardDescription>
          </CardHeader>
          <CardContent>
            <SpendPaceChart
              data={cumulativeByDay(purchases.map((p) => ({ day: p.purchasedOn.getUTCDate(), price: p.price })), elapsed)}
              daysInMonth={dim}
              budget={budget.amount}
              currency={currency}
            />
          </CardContent>
        </Card>
        <CategoryCard rows={spendByCategory(purchases)} currency={currency} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-2">
        <PurchasesCard
          rows={list.items}
          page={list.page}
          pageCount={list.pageCount}
          total={list.total}
          currency={currency}
          todayKey={todayKey}
          hrefFor={(p) => {
            const params = new URLSearchParams();
            if (!isCurrent) params.set("month", key);
            if (p > 1) params.set("page", String(p));
            const qs = params.toString();
            return qs ? `/budget?${qs}` : "/budget";
          }}
        />
        <ValueCard rows={value} currency={currency} />
      </div>
    </div>
  );
}

function BudgetSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading budget">
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-3xl" />)}
      </div>
      <Skeleton className="h-80 rounded-3xl" />
    </div>
  );
}
