"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

/**
 * Cumulative spend (solid) against an even budget pace (dashed), one y-axis in currency.
 * Both series are named in the legend under the chart, so identity isn't carried by colour alone.
 */
export function SpendPaceChart({
  data,
  daysInMonth,
  budget,
  currency,
}: {
  data: { day: number; spent: number }[];
  daysInMonth: number;
  budget: number;
  currency: string;
}) {
  const fmt = new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 });
  const rows = Array.from({ length: daysInMonth }, (_, i) => ({
    day: i + 1,
    spent: data[i]?.spent ?? null,
    pace: budget > 0 ? Math.round((budget / daysInMonth) * (i + 1)) : null,
  }));

  return (
    <div className="space-y-3">
      <div className="h-60 w-full" role="img" aria-label={`Spending so far ${fmt.format(data.at(-1)?.spent ?? 0)} against a budget of ${fmt.format(budget)}`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} interval="preserveStartEnd" minTickGap={20} />
            <YAxis tickLine={false} axisLine={false} width={64} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} tickFormatter={(v: number) => fmt.format(v)} />
            <Tooltip
              cursor={{ stroke: "var(--muted-foreground)", strokeOpacity: 0.4 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const spent = payload.find((p) => p.dataKey === "spent")?.value as number | null | undefined;
                const pace = payload.find((p) => p.dataKey === "pace")?.value as number | null | undefined;
                return (
                  <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
                    <p className="text-muted-foreground">Day {label}</p>
                    {spent != null ? <p className="mt-0.5 font-semibold text-popover-foreground tabular-nums">Spent {fmt.format(spent)}</p> : null}
                    {pace != null ? <p className="text-muted-foreground tabular-nums">Budget pace {fmt.format(pace)}</p> : null}
                  </div>
                );
              }}
            />
            <Line dataKey="pace" stroke="var(--muted-foreground)" strokeDasharray="4 4" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            <Line dataKey="spent" stroke="var(--chart-1)" strokeWidth={2} dot={false} connectNulls={false} activeDot={{ r: 4 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-4 text-[13px] text-muted-foreground">
        <span className="flex items-center gap-2"><span className="h-0.5 w-5 rounded bg-chart-1" aria-hidden /> Spent so far</span>
        <span className="flex items-center gap-2"><span className="w-5 border-t-2 border-dashed border-muted-foreground" aria-hidden /> Even pace to budget</span>
      </div>
    </div>
  );
}
