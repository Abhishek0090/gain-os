import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate, formatSignedKg } from "@/lib/format";
import type { PeriodAverage } from "@/lib/services/weight-stats";
import { cn } from "@/lib/utils";

function AverageList({ rows, period }: { rows: PeriodAverage[]; period: "week" | "month" }) {
  if (rows.length === 0) {
    return <p className="rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">No weigh-ins yet.</p>;
  }
  return (
    <ul className="divide-y rounded-2xl border">
      {rows.map((r, i) => {
        const prev = rows[i + 1];
        const change = prev ? r.averageKg - prev.averageKg : null;
        return (
          <li key={r.start.getTime()} className="flex items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="text-[15px] font-medium">
                {period === "week"
                  ? `Week of ${formatDate(r.start, { day: "numeric", month: "short" })}`
                  : formatDate(r.start, { month: "long", year: "numeric" })}
              </p>
              <p className="text-[13px] text-muted-foreground">
                {r.entries} {r.entries === 1 ? "weigh-in" : "weigh-ins"}
                {r.entries > 1 ? ` · ${r.minKg.toFixed(1)}-${r.maxKg.toFixed(1)} kg` : ""}
              </p>
            </div>
            <div className="text-right">
              <p className="text-base font-semibold tabular-nums">{r.averageKg.toFixed(1)} kg</p>
              <p className={cn("text-[13px] tabular-nums", change === null ? "text-muted-foreground" : change >= 0 ? "text-success" : "text-warning")}>
                {change === null ? "Earliest" : `${formatSignedKg(change, 1)} vs previous`}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function AveragesCard({ weekly, monthly }: { weekly: PeriodAverage[]; monthly: PeriodAverage[] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Averages</CardTitle>
        <CardDescription>Averages smooth out day-to-day water and food swings</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="week" className="gap-4">
          <TabsList>
            <TabsTrigger value="week">Weekly</TabsTrigger>
            <TabsTrigger value="month">Monthly</TabsTrigger>
          </TabsList>
          <TabsContent value="week">
            <AverageList rows={weekly.slice(0, 8)} period="week" />
          </TabsContent>
          <TabsContent value="month">
            <AverageList rows={monthly.slice(0, 6)} period="month" />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
