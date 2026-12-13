"use client";

import { useId, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export type WeightChartPoint = { date: string; weightKg: number };

const RANGES = [
  { value: "1w", label: "Week", days: 7 },
  { value: "1m", label: "Month", days: 30 },
  { value: "3m", label: "3 months", days: 91 },
  { value: "1y", label: "Year", days: 365 },
] as const;
type Range = (typeof RANGES)[number]["value"];

const dayFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const fullFmt = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const toTime = (key: string) => Date.parse(`${key}T00:00:00Z`);

/**
 * One series (the user's logged weights) plus a dashed target reference line.
 * Ranges count back from today, so a range with no entries shows a real empty state, not a stretched line.
 */
export function WeightChart({ points, todayKey, targetKg }: { points: WeightChartPoint[]; todayKey: string; targetKg: number }) {
  const [range, setRange] = useState<Range>("1m");
  const gradientId = useId().replace(/:/g, "");

  const data = useMemo(() => {
    const days = RANGES.find((r) => r.value === range)!.days;
    const from = toTime(todayKey) - (days - 1) * 86_400_000;
    return points.filter((p) => toTime(p.date) >= from).map((p) => ({ t: toTime(p.date), weightKg: p.weightKg }));
  }, [points, range, todayKey]);

  const domain = useMemo(() => {
    const values = [...data.map((d) => d.weightKg), targetKg];
    const min = Math.min(...values);
    const max = Math.max(...values);
    return [Math.floor(min - 1), Math.ceil(max + 1)];
  }, [data, targetKg]);

  return (
    <div className="space-y-4">
      <ToggleGroup
        type="single"
        value={range}
        onValueChange={(v) => v && setRange(v as Range)}
        variant="outline"
        size="sm"
        spacing={2}
        aria-label="Chart range"
      >
        {RANGES.map((r) => (
          <ToggleGroupItem key={r.value} value={r.value} className="px-4 text-sm data-[state=on]:border-primary/40 data-[state=on]:bg-primary/10 data-[state=on]:text-primary">
            {r.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {data.length === 0 ? (
        <div className="grid h-64 place-items-center rounded-2xl border border-dashed bg-muted/30 text-sm text-muted-foreground">
          No weight entries in this range.
        </div>
      ) : (
        <div className="h-64 w-full" role="img" aria-label={`Weight chart with ${data.length} entries, target ${targetKg} kg`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
              <XAxis
                dataKey="t"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                tickFormatter={(t: number) => dayFmt.format(t)}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                minTickGap={28}
                padding={{ left: 8, right: 8 }}
              />
              <YAxis
                domain={domain}
                allowDecimals={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                width={52}
                tickFormatter={(v: number) => `${v} kg`}
              />
              <ReferenceLine
                y={targetKg}
                stroke="var(--muted-foreground)"
                strokeDasharray="4 4"
                label={{ value: `Target ${targetKg} kg`, position: "insideTopRight", fill: "var(--muted-foreground)", fontSize: 12 }}
              />
              <Tooltip
                cursor={{ stroke: "var(--muted-foreground)", strokeOpacity: 0.4 }}
                content={({ active, payload }) => {
                  const p = payload?.[0]?.payload as { t: number; weightKg: number } | undefined;
                  if (!active || !p) return null;
                  return (
                    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
                      <p className="text-muted-foreground">{fullFmt.format(p.t)}</p>
                      <p className="mt-0.5 text-sm font-semibold text-popover-foreground tabular-nums">{p.weightKg.toFixed(1)} kg</p>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="weightKg"
                stroke="var(--chart-1)"
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                dot={data.length <= 31 ? { r: 3.5, fill: "var(--card)", stroke: "var(--chart-1)", strokeWidth: 2 } : false}
                activeDot={{ r: 5, fill: "var(--chart-1)", stroke: "var(--card)", strokeWidth: 2 }}
                isAnimationActive
                animationDuration={500}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
