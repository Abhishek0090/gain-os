import { Scale } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { Pager } from "@/components/shared/pager";
import { toDateKey } from "@/lib/dates";
import { formatDate, formatSignedKg } from "@/lib/format";
import type { WeightRow } from "@/lib/services/weight";
import { cn } from "@/lib/utils";
import { WeightRowActions } from "./weight-row-actions";

export function WeightHistory({
  rows,
  page,
  pageCount,
  total,
  todayKey,
}: {
  rows: WeightRow[];
  page: number;
  pageCount: number;
  total: number;
  todayKey: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>History</CardTitle>
        <CardDescription>Every weigh-in you have logged, newest first</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {rows.length === 0 ? (
          <EmptyState icon={Scale} title="No weigh-ins yet" description="Log your weight to start tracking your trend." />
        ) : (
          <div className="overflow-x-auto rounded-2xl border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="pl-4">Date</TableHead>
                  <TableHead className="text-right">Weight</TableHead>
                  <TableHead className="text-right">Change</TableHead>
                  <TableHead>Note</TableHead>
                  <TableHead className="w-24 pr-4"><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="pl-4 font-medium whitespace-nowrap">
                      {formatDate(r.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{r.weightKg.toFixed(1)} kg</TableCell>
                    <TableCell
                      className={cn(
                        "text-right tabular-nums",
                        r.changeKg === null || r.changeKg === 0 ? "text-muted-foreground" : r.changeKg > 0 ? "text-success" : "text-warning",
                      )}
                    >
                      {r.changeKg === null ? "First entry" : formatSignedKg(r.changeKg, 1)}
                    </TableCell>
                    <TableCell className="max-w-64 truncate text-muted-foreground">{r.note ?? ""}</TableCell>
                    <TableCell className="pr-4">
                      <WeightRowActions
                        todayKey={todayKey}
                        entry={{ id: r.id, date: toDateKey(r.date), weightKg: r.weightKg, note: r.note }}
                        label={formatDate(r.date, { day: "numeric", month: "short" })}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <Pager
          page={page}
          pageCount={pageCount}
          total={total}
          noun="entries"
          hrefFor={(p) => (p > 1 ? `/weight?page=${p}` : "/weight")}
        />
      </CardContent>
    </Card>
  );
}
