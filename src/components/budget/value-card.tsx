import { Beef } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { ValueRow } from "@/lib/services/budget-calc";

export function ValueCard({ rows, currency }: { rows: ValueRow[]; currency: string }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Protein for your money</CardTitle>
        <CardDescription>Linked purchases from the last 90 days, cheapest protein first</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {rows.length === 0 ? (
          <EmptyState
            icon={Beef}
            title="Not enough data yet"
            description="Link purchases to foods (for example milk, eggs, soya chunks) to compare cost per serving and per gram of protein."
            className="py-8"
          />
        ) : (
          <>
            <div className="overflow-x-auto rounded-2xl border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="pl-4">Food</TableHead>
                    <TableHead className="text-right">Per g protein</TableHead>
                    <TableHead className="text-right">Per serving</TableHead>
                    <TableHead className="pr-4 text-right">Spent</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r, i) => (
                    <TableRow key={r.foodId}>
                      <TableCell className="pl-4">
                        <span className="font-medium">{r.name}</span>
                        {i === 0 && r.costPerGramProtein !== null ? (
                          <span className="ml-2 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">Best value</span>
                        ) : null}
                        <span className="block text-xs text-muted-foreground">{formatNumber(r.totalProteinG)} g protein bought</span>
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {r.costPerGramProtein === null ? <span className="font-normal text-muted-foreground">No protein</span> : formatCurrency(r.costPerGramProtein, currency, 2)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{formatCurrency(r.costPerServing, currency, 2)}</TableCell>
                      <TableCell className="pr-4 text-right text-muted-foreground tabular-nums">{formatCurrency(r.totalSpent, currency)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="text-xs text-muted-foreground">Estimates from each food&apos;s reference values. Brands and cooking change the real numbers.</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
