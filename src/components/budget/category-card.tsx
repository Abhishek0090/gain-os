import { PieChart } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { CATEGORY_LABELS } from "@/lib/config/food";
import { formatCurrency } from "@/lib/format";
import type { FoodCategory } from "@/lib/generated/prisma/enums";

/** Sorted horizontal bars, labelled with amount and share, so no legend or colour key is needed. */
export function CategoryCard({ rows, currency }: { rows: { category: FoodCategory; amount: number; share: number }[]; currency: string }) {
  const max = Math.max(...rows.map((r) => r.amount), 1);
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Spending by category</CardTitle>
        <CardDescription>Where this month&apos;s money went</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <EmptyState icon={PieChart} title="No purchases this month" description="Add what you buy to see where the money goes." className="py-8" />
        ) : (
          <ul className="space-y-4">
            {rows.map((r) => (
              <li key={r.category} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium">{CATEGORY_LABELS[r.category]}</span>
                  <span className="text-muted-foreground tabular-nums">
                    <span className="font-semibold text-foreground">{formatCurrency(r.amount, currency)}</span> · {Math.round(r.share * 100)}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(r.amount / max) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
