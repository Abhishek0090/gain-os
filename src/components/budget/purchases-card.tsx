import { Link2, Pencil, ShoppingBasket, Trash2 } from "lucide-react";
import { deletePurchaseAction } from "@/actions/budget";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { Pager } from "@/components/shared/pager";
import { ConfirmDeleteButton } from "@/components/shared/confirm-delete-button";
import { CATEGORY_LABELS } from "@/lib/config/food";
import { toDateKey } from "@/lib/dates";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { UNIT_LABELS } from "@/lib/services/nutrition-calc";
import type { PurchaseRow } from "@/lib/services/budget";
import { PurchaseDialog } from "./purchase-dialog";

export function PurchasesCard({
  rows,
  page,
  pageCount,
  total,
  currency,
  todayKey,
  hrefFor,
}: {
  rows: PurchaseRow[];
  page: number;
  pageCount: number;
  total: number;
  currency: string;
  todayKey: string;
  hrefFor: (page: number) => string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Purchases</CardTitle>
        <CardDescription>Everything you bought this month, newest first</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {rows.length === 0 ? (
          <EmptyState icon={ShoppingBasket} title="No purchases" description="Add groceries, milk, eggs and supplements as you buy them." />
        ) : (
          <ul className="divide-y rounded-2xl border">
            {rows.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 truncate text-[15px] font-medium">
                    {p.productName}
                    {p.food ? <Link2 className="size-3.5 shrink-0 text-primary" aria-label={`Linked to ${p.food.name}`} /> : null}
                  </p>
                  <p className="truncate text-[13px] text-muted-foreground">
                    {formatDate(p.purchasedOn, { day: "numeric", month: "short" })} · {CATEGORY_LABELS[p.category]} · {formatNumber(p.quantity, 2)} {UNIT_LABELS[p.unit]}
                    {p.notes ? ` · ${p.notes}` : ""}
                  </p>
                </div>
                <p className="shrink-0 text-base font-semibold tabular-nums">{formatCurrency(p.price, currency, 2)}</p>
                <div className="flex shrink-0">
                  <PurchaseDialog
                    currency={currency}
                    todayKey={todayKey}
                    purchase={{
                      id: p.id,
                      food: p.food,
                      values: {
                        productName: p.productName,
                        category: p.category,
                        quantity: p.quantity,
                        unit: p.unit,
                        price: p.price,
                        purchasedOn: toDateKey(p.purchasedOn),
                        foodId: p.food?.id ?? null,
                        notes: p.notes ?? "",
                      },
                    }}
                    trigger={
                      <Button variant="ghost" size="icon-sm" aria-label={`Edit ${p.productName}`}>
                        <Pencil />
                      </Button>
                    }
                  />
                  <ConfirmDeleteButton
                    id={p.id}
                    action={deletePurchaseAction}
                    title={`Delete ${p.productName}?`}
                    description={`${formatCurrency(p.price, currency, 2)} will be removed from this month's spending.`}
                    trigger={
                      <Button variant="ghost" size="icon-sm" aria-label={`Delete ${p.productName}`} className="text-muted-foreground hover:text-destructive">
                        <Trash2 />
                      </Button>
                    }
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pager page={page} pageCount={pageCount} total={total} noun="purchases" hrefFor={hrefFor} />
      </CardContent>
    </Card>
  );
}
