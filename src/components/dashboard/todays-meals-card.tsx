import Link from "next/link";
import { Coffee, Cookie, Moon, Plus, Sun, type LucideIcon } from "lucide-react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import type { DayMeal } from "@/lib/services/nutrition";
import type { MealType } from "@/lib/generated/prisma/enums";

const MEAL_ICONS: Record<MealType, LucideIcon> = {
  BREAKFAST: Coffee,
  LUNCH: Sun,
  SNACK: Cookie,
  DINNER: Moon,
};

const UNIT_LABEL: Record<string, string> = { G: "g", ML: "ml", PIECE: "pc", SERVING: "serving" };

export function TodaysMealsCard({ meals }: { meals: DayMeal[] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Today&apos;s meals</CardTitle>
        <CardDescription>What you have logged so far today</CardDescription>
        <CardAction>
          <Button asChild size="sm" variant="outline">
            <Link href="/diary">
              <Plus /> Add food
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-3 sm:grid-cols-2">
          {meals.map((meal) => {
            const Icon = MEAL_ICONS[meal.type];
            const empty = meal.items.length === 0;
            return (
              <li key={meal.type} className="flex flex-col gap-3 rounded-2xl border bg-background/60 p-4 transition-colors hover:border-primary/30">
                <div className="flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-2xl bg-accent text-accent-foreground">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold">{meal.label}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {empty ? "Nothing logged" : `${formatNumber(meal.totals.calories)} kcal · ${formatNumber(meal.totals.proteinG)} g protein`}
                    </p>
                  </div>
                </div>
                {empty ? (
                  <Link
                    href="/diary"
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed py-3 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <Plus className="size-3.5" aria-hidden /> Log {meal.label.toLowerCase()}
                  </Link>
                ) : (
                  <ul className="space-y-1.5 text-sm">
                    {meal.items.slice(0, 3).map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-3">
                        <span className="truncate">
                          {item.name}{" "}
                          <span className="text-muted-foreground">
                            · {formatNumber(item.quantity, 1)} {UNIT_LABEL[item.unit] ?? item.unit}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{formatNumber(item.calories)} kcal</span>
                      </li>
                    ))}
                    {meal.items.length > 3 ? (
                      <li className="text-xs text-muted-foreground">+{meal.items.length - 3} more</li>
                    ) : null}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
